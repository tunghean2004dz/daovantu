package com.tingbox.bootstrap;

import com.tingbox.modules.customer.domain.Customer;
import com.tingbox.modules.customer.repository.CustomerRepository;
import com.tingbox.modules.location.domain.Location;
import com.tingbox.modules.location.repository.LocationRepository;
import com.tingbox.modules.provider.domain.Provider;
import com.tingbox.modules.provider.repository.ProviderRepository;
import com.tingbox.modules.trip.domain.Trip;
import com.tingbox.modules.trip.repository.TripRepository;
import com.tingbox.modules.user.domain.Permission;
import com.tingbox.modules.user.domain.Role;
import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.domain.UserStatus;
import com.tingbox.modules.user.repository.PermissionRepository;
import com.tingbox.modules.user.repository.RoleRepository;
import com.tingbox.modules.user.repository.UserRepository;
import com.tingbox.modules.user.service.PermissionCatalog;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class BootstrapData implements ApplicationRunner {

    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final ProviderRepository providerRepository;
    private final LocationRepository locationRepository;
    private final TripRepository tripRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedPermissionsAndRoles();
        User admin = seedUser("System Administrator", "admin@tingbox.local", "Admin@12345", UserStatus.ACTIVE, List.of("ROLE_ADMIN"));
        User user = seedUser("Demo User", "user@tingbox.local", "User@12345", UserStatus.ACTIVE, List.of("ROLE_USER"));
        seedCustomer(user);
        Provider provider = seedProvider();
        List<Location> locations = seedLocations();
        seedTrips(provider, locations);
    }

    private void seedPermissionsAndRoles() {
        PermissionCatalog.all().forEach(code -> permissionRepository.findByCode(code).orElseGet(() -> {
            Permission permission = new Permission();
            permission.setCode(code);
            permission.setName(code.replace('_', ' '));
            return permissionRepository.save(permission);
        }));

        Role userRole = roleRepository.findByCode("ROLE_USER").orElseGet(Role::new);
        userRole.setCode("ROLE_USER");
        userRole.setName("Standard User");
        userRole.setDescription("Can manage personal account, customer profile, and view trips.");
        userRole.setPermissions(new LinkedHashSet<>(permissionRepository.findByCodeIn(List.of(
            PermissionCatalog.USER_PROFILE_READ,
            PermissionCatalog.USER_PROFILE_UPDATE,
            PermissionCatalog.CUSTOMER_MANAGE,
            PermissionCatalog.CUSTOMER_ACTIVITY_READ,
            PermissionCatalog.TRIP_READ
        ))));
        roleRepository.save(userRole);

        Role adminRole = roleRepository.findByCode("ROLE_ADMIN").orElseGet(Role::new);
        adminRole.setCode("ROLE_ADMIN");
        adminRole.setName("Administrator");
        adminRole.setDescription("Has access to all administrative capabilities.");
        adminRole.setPermissions(new LinkedHashSet<>(permissionRepository.findAll()));
        roleRepository.save(adminRole);
    }

    private User seedUser(String fullName, String email, String password, UserStatus status, List<String> roleCodes) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User user = new User();
            user.setFullName(fullName);
            user.setEmail(email);
            user.setPhone(null);
            user.setPasswordHash(passwordEncoder.encode(password));
            user.setStatus(status);
            user.setRoles(new LinkedHashSet<>(roleRepository.findByCodeIn(roleCodes)));
            return userRepository.save(user);
        });
    }

    private void seedCustomer(User user) {
        if (customerRepository.existsByUserId(user.getId())) {
            return;
        }
        Customer customer = new Customer();
        customer.setUser(user);
        customer.setDob(LocalDate.of(1994, 5, 18));
        customer.setGender("MALE");
        customer.setAddress("Ho Chi Minh City, Vietnam");
        customerRepository.save(customer);
    }

    private Provider seedProvider() {
        return providerRepository.findAllByOrderByNameAsc().stream().findFirst().orElseGet(() -> {
            Provider provider = new Provider();
            provider.setName("SkyBus Travel");
            provider.setTaxCode("TBX-001");
            provider.setPhone("+84 28 5555 0101");
            provider.setEmail("ops@skybustravel.local");
            provider.setAddress("District 1, Ho Chi Minh City");
            provider.setStatus("ACTIVE");
            return providerRepository.save(provider);
        });
    }

    private List<Location> seedLocations() {
        if (locationRepository.count() >= 3) {
            return locationRepository.findAllByOrderByNameAsc();
        }
        Location hanoi = createLocation("Noi Bai International Airport", "AIRPORT", "Vietnam", "Hanoi");
        Location hcm = createLocation("Mien Dong Coach Terminal", "BUS_STATION", "Vietnam", "Ho Chi Minh City");
        Location danang = createLocation("Da Nang Railway Station", "TRAIN_STATION", "Vietnam", "Da Nang");
        return List.of(hanoi, hcm, danang);
    }

    private Location createLocation(String name, String type, String country, String city) {
        Location location = new Location();
        location.setName(name);
        location.setLocationType(type);
        location.setCountry(country);
        location.setCity(city);
        location.setStatus("ACTIVE");
        return locationRepository.save(location);
    }

    private void seedTrips(Provider provider, List<Location> locations) {
        if (tripRepository.count() > 0 || locations.size() < 2) {
            return;
        }
        Trip trip = new Trip();
        trip.setProvider(provider);
        trip.setTripType("ONE_WAY");
        trip.setFromLocation(locations.get(0));
        trip.setToLocation(locations.get(1));
        trip.setDepartureTime(OffsetDateTime.now(ZoneOffset.UTC).plusDays(1).withHour(8).withMinute(30).withSecond(0).withNano(0));
        trip.setArrivalTime(OffsetDateTime.now(ZoneOffset.UTC).plusDays(1).withHour(12).withMinute(30).withSecond(0).withNano(0));
        trip.setPrice(new BigDecimal("450000.00"));
        trip.setStatus("SCHEDULED");
        tripRepository.save(trip);
    }
}
