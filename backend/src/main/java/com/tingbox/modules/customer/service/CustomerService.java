package com.tingbox.modules.customer.service;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.activity.repository.ActivityLogRepository;
import com.tingbox.modules.activity.service.ActivityLogService;
import com.tingbox.modules.customer.domain.Customer;
import com.tingbox.modules.customer.domain.CustomerContact;
import com.tingbox.modules.customer.domain.DocumentVerificationStatus;
import com.tingbox.modules.customer.domain.IdentityDocument;
import com.tingbox.modules.customer.domain.PassengerProfile;
import com.tingbox.modules.customer.dto.CustomerDtos;
import com.tingbox.modules.customer.repository.CustomerContactRepository;
import com.tingbox.modules.customer.repository.CustomerRepository;
import com.tingbox.modules.customer.repository.IdentityDocumentRepository;
import com.tingbox.modules.customer.repository.PassengerProfileRepository;
import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.repository.UserRepository;
import com.tingbox.security.SecurityUtils;
import com.tingbox.security.UserPrincipal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final CustomerContactRepository customerContactRepository;
    private final IdentityDocumentRepository identityDocumentRepository;
    private final PassengerProfileRepository passengerProfileRepository;
    private final ActivityLogRepository activityLogRepository;
    private final ActivityLogService activityLogService;
    private final UserRepository userRepository;

    public List<CustomerDtos.CustomerSummaryResponse> listCustomers(UserPrincipal principal) {
        if (SecurityUtils.isAdmin(principal)) {
            return customerRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toSummary).toList();
        }
        return customerRepository.findByUserId(principal.userId()).stream().map(this::toSummary).toList();
    }

    public CustomerDtos.CustomerResponse getCustomer(UserPrincipal principal, UUID customerId) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        return toResponse(customer);
    }

    @Transactional
    public CustomerDtos.CustomerResponse createCustomer(UserPrincipal principal, CustomerDtos.CustomerRequest request) {
        User owner = resolveOwner(principal, request.userId());
        if (owner != null && customerRepository.existsByUserId(owner.getId())) {
            throw ExceptionFactory.conflict("A customer profile already exists for this user.");
        }
        Customer customer = new Customer();
        customer.setUser(owner);
        applyCustomer(customer, request);
        customerRepository.save(customer);
        activityLogService.log("CUSTOMER_CREATED", resolveActor(principal), customer);
        return toResponse(customer);
    }

    @Transactional
    public CustomerDtos.CustomerResponse updateCustomer(UserPrincipal principal, UUID customerId, CustomerDtos.CustomerRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        if (SecurityUtils.isAdmin(principal) && request.userId() != null) {
            User owner = userRepository.findById(request.userId())
                .orElseThrow(() -> ExceptionFactory.notFound("Target user was not found."));
            UUID currentOwnerId = customer.getUser() == null ? null : customer.getUser().getId();
            if (!owner.getId().equals(currentOwnerId) && customerRepository.existsByUserId(owner.getId())) {
                throw ExceptionFactory.conflict("A customer profile already exists for this user.");
            }
            customer.setUser(owner);
        }
        applyCustomer(customer, request);
        activityLogService.log("CUSTOMER_UPDATED", resolveActor(principal), customer);
        return toResponse(customer);
    }

    public List<CustomerDtos.CustomerContactResponse> listContacts(UserPrincipal principal, UUID customerId) {
        resolveAccessibleCustomer(principal, customerId);
        return customerContactRepository.findByCustomerIdOrderByTypeAscValueAsc(customerId).stream().map(this::toContactResponse).toList();
    }

    @Transactional
    public CustomerDtos.CustomerContactResponse createContact(UserPrincipal principal, UUID customerId, CustomerDtos.CustomerContactRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        if (request.isPrimary()) {
            demotePrimaryContacts(customerId);
        }
        CustomerContact contact = new CustomerContact();
        contact.setCustomer(customer);
        contact.setType(request.type().trim().toUpperCase());
        contact.setValue(request.value().trim());
        contact.setPrimaryContact(request.isPrimary());
        customerContactRepository.save(contact);
        activityLogService.log("CUSTOMER_CONTACT_CREATED", resolveActor(principal), customer);
        return toContactResponse(contact);
    }

    @Transactional
    public CustomerDtos.CustomerContactResponse updateContact(UserPrincipal principal, UUID customerId, UUID contactId, CustomerDtos.CustomerContactRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        CustomerContact contact = customerContactRepository.findByIdAndCustomerId(contactId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Contact not found."));
        if (request.isPrimary()) {
            demotePrimaryContacts(customerId);
        }
        contact.setType(request.type().trim().toUpperCase());
        contact.setValue(request.value().trim());
        contact.setPrimaryContact(request.isPrimary());
        activityLogService.log("CUSTOMER_CONTACT_UPDATED", resolveActor(principal), customer);
        return toContactResponse(contact);
    }

    @Transactional
    public void deleteContact(UserPrincipal principal, UUID customerId, UUID contactId) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        CustomerContact contact = customerContactRepository.findByIdAndCustomerId(contactId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Contact not found."));
        customerContactRepository.delete(contact);
        activityLogService.log("CUSTOMER_CONTACT_DELETED", resolveActor(principal), customer);
    }

    public List<CustomerDtos.IdentityDocumentResponse> listDocuments(UserPrincipal principal, UUID customerId) {
        resolveAccessibleCustomer(principal, customerId);
        return identityDocumentRepository.findByCustomerIdOrderByDocTypeAscDocNoAsc(customerId).stream().map(this::toDocumentResponse).toList();
    }

    @Transactional
    public CustomerDtos.IdentityDocumentResponse createDocument(UserPrincipal principal, UUID customerId, CustomerDtos.IdentityDocumentRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        validateDocument(request);
        if (identityDocumentRepository.existsByCustomerIdAndDocNoIgnoreCase(customerId, request.docNo().trim())) {
            throw ExceptionFactory.conflict("Document number already exists for this customer.");
        }
        IdentityDocument document = new IdentityDocument();
        document.setCustomer(customer);
        applyDocument(document, request);
        document.setVerifiedStatus(DocumentVerificationStatus.PENDING);
        identityDocumentRepository.save(document);
        activityLogService.log("CUSTOMER_DOCUMENT_CREATED", resolveActor(principal), customer);
        return toDocumentResponse(document);
    }

    @Transactional
    public CustomerDtos.IdentityDocumentResponse updateDocument(UserPrincipal principal, UUID customerId, UUID documentId, CustomerDtos.IdentityDocumentRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        IdentityDocument document = identityDocumentRepository.findByIdAndCustomerId(documentId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Document not found."));
        validateDocument(request);
        if (!document.getDocNo().equalsIgnoreCase(request.docNo().trim())
            && identityDocumentRepository.existsByCustomerIdAndDocNoIgnoreCase(customerId, request.docNo().trim())) {
            throw ExceptionFactory.conflict("Document number already exists for this customer.");
        }
        applyDocument(document, request);
        document.setVerifiedStatus(DocumentVerificationStatus.PENDING);
        activityLogService.log("CUSTOMER_DOCUMENT_UPDATED", resolveActor(principal), customer);
        return toDocumentResponse(document);
    }

    @Transactional
    public CustomerDtos.IdentityDocumentResponse verifyDocument(UserPrincipal principal, UUID customerId, UUID documentId) {
        if (!SecurityUtils.isAdmin(principal)) {
            throw ExceptionFactory.forbidden("Only administrators can verify documents.");
        }
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        IdentityDocument document = identityDocumentRepository.findByIdAndCustomerId(documentId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Document not found."));
        document.setVerifiedStatus(DocumentVerificationStatus.VERIFIED);
        activityLogService.log("CUSTOMER_DOCUMENT_VERIFIED", resolveActor(principal), customer);
        return toDocumentResponse(document);
    }

    @Transactional
    public void deleteDocument(UserPrincipal principal, UUID customerId, UUID documentId) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        IdentityDocument document = identityDocumentRepository.findByIdAndCustomerId(documentId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Document not found."));
        identityDocumentRepository.delete(document);
        activityLogService.log("CUSTOMER_DOCUMENT_DELETED", resolveActor(principal), customer);
    }

    public List<CustomerDtos.PassengerProfileResponse> listPassengers(UserPrincipal principal, UUID customerId) {
        resolveAccessibleCustomer(principal, customerId);
        return passengerProfileRepository.findByCustomerIdOrderByFullNameAsc(customerId).stream().map(this::toPassengerResponse).toList();
    }

    @Transactional
    public CustomerDtos.PassengerProfileResponse createPassenger(UserPrincipal principal, UUID customerId, CustomerDtos.PassengerProfileRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        PassengerProfile passenger = new PassengerProfile();
        passenger.setCustomer(customer);
        applyPassenger(passenger, request);
        passengerProfileRepository.save(passenger);
        activityLogService.log("PASSENGER_PROFILE_CREATED", resolveActor(principal), customer);
        return toPassengerResponse(passenger);
    }

    @Transactional
    public CustomerDtos.PassengerProfileResponse updatePassenger(UserPrincipal principal, UUID customerId, UUID passengerId, CustomerDtos.PassengerProfileRequest request) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        PassengerProfile passenger = passengerProfileRepository.findByIdAndCustomerId(passengerId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Passenger profile not found."));
        applyPassenger(passenger, request);
        activityLogService.log("PASSENGER_PROFILE_UPDATED", resolveActor(principal), customer);
        return toPassengerResponse(passenger);
    }

    @Transactional
    public void deletePassenger(UserPrincipal principal, UUID customerId, UUID passengerId) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        PassengerProfile passenger = passengerProfileRepository.findByIdAndCustomerId(passengerId, customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Passenger profile not found."));
        passengerProfileRepository.delete(passenger);
        activityLogService.log("PASSENGER_PROFILE_DELETED", resolveActor(principal), customer);
    }

    public List<CustomerDtos.ActivityResponse> listActivities(UserPrincipal principal, UUID customerId) {
        Customer customer = resolveAccessibleCustomer(principal, customerId);
        return activityResponses(customer.getId());
    }

    private Customer resolveAccessibleCustomer(UserPrincipal principal, UUID customerId) {
        Customer customer = customerRepository.findById(customerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Customer not found."));
        if (!SecurityUtils.isAdmin(principal)) {
            if (customer.getUser() == null || !customer.getUser().getId().equals(principal.userId())) {
                throw ExceptionFactory.forbidden("You can only access your own customer profile.");
            }
        }
        return customer;
    }

    private User resolveOwner(UserPrincipal principal, UUID requestedUserId) {
        if (SecurityUtils.isAdmin(principal)) {
            if (requestedUserId == null) {
                return null;
            }
            return userRepository.findById(requestedUserId)
                .orElseThrow(() -> ExceptionFactory.notFound("Target user was not found."));
        }
        if (requestedUserId != null && !requestedUserId.equals(principal.userId())) {
            throw ExceptionFactory.forbidden("You can only create a profile for your own account.");
        }
        return userRepository.findById(principal.userId())
            .orElseThrow(() -> ExceptionFactory.notFound("User account was not found."));
    }

    private User resolveActor(UserPrincipal principal) {
        return principal == null ? null : userRepository.findById(principal.userId()).orElse(null);
    }

    private void applyCustomer(Customer customer, CustomerDtos.CustomerRequest request) {
        customer.setDob(request.dob());
        customer.setGender(normalize(request.gender()));
        customer.setAddress(normalize(request.address()));
    }

    private void applyDocument(IdentityDocument document, CustomerDtos.IdentityDocumentRequest request) {
        document.setDocType(request.docType().trim().toUpperCase());
        document.setDocNo(request.docNo().trim().toUpperCase());
        document.setIssueDate(request.issueDate());
        document.setIssuePlace(normalize(request.issuePlace()));
        document.setExpiryDate(request.expiryDate());
        document.setImageUrl(normalize(request.imageUrl()));
    }

    private void applyPassenger(PassengerProfile passenger, CustomerDtos.PassengerProfileRequest request) {
        passenger.setFullName(request.fullName().trim());
        passenger.setDob(request.dob());
        passenger.setGender(normalize(request.gender()));
        passenger.setNote(normalize(request.note()));
    }

    private void validateDocument(CustomerDtos.IdentityDocumentRequest request) {
        if (request.issueDate() != null && request.expiryDate() != null && request.expiryDate().isBefore(request.issueDate())) {
            throw ExceptionFactory.badRequest("Document expiry date must be on or after the issue date.");
        }
    }

    private void demotePrimaryContacts(UUID customerId) {
        customerContactRepository.findByCustomerIdOrderByTypeAscValueAsc(customerId).forEach(contact -> contact.setPrimaryContact(false));
    }

    private CustomerDtos.CustomerSummaryResponse toSummary(Customer customer) {
        return new CustomerDtos.CustomerSummaryResponse(
            customer.getId(),
            ownerResponse(customer),
            customer.getDob(),
            customer.getGender(),
            customer.getAddress(),
            customer.getCreatedAt(),
            customer.getUpdatedAt()
        );
    }

    private CustomerDtos.CustomerResponse toResponse(Customer customer) {
        return new CustomerDtos.CustomerResponse(
            customer.getId(),
            ownerResponse(customer),
            customer.getDob(),
            customer.getGender(),
            customer.getAddress(),
            customerContactRepository.findByCustomerIdOrderByTypeAscValueAsc(customer.getId()).stream().map(this::toContactResponse).toList(),
            identityDocumentRepository.findByCustomerIdOrderByDocTypeAscDocNoAsc(customer.getId()).stream().map(this::toDocumentResponse).toList(),
            passengerProfileRepository.findByCustomerIdOrderByFullNameAsc(customer.getId()).stream().map(this::toPassengerResponse).toList(),
            activityResponses(customer.getId()),
            customer.getCreatedAt(),
            customer.getUpdatedAt()
        );
    }

    private List<CustomerDtos.ActivityResponse> activityResponses(UUID customerId) {
        return activityLogRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
            .map(log -> new CustomerDtos.ActivityResponse(
                log.getId(),
                log.getAction(),
                log.getActorUser() == null ? null : log.getActorUser().getEmail(),
                log.getIpAddress(),
                log.getDeviceInfo(),
                log.getCreatedAt()
            ))
            .toList();
    }

    private CustomerDtos.CustomerOwnerResponse ownerResponse(Customer customer) {
        if (customer.getUser() == null) {
            return null;
        }
        return new CustomerDtos.CustomerOwnerResponse(customer.getUser().getId(), customer.getUser().getFullName(), customer.getUser().getEmail());
    }

    private CustomerDtos.CustomerContactResponse toContactResponse(CustomerContact contact) {
        return new CustomerDtos.CustomerContactResponse(contact.getId(), contact.getType(), contact.getValue(), contact.isPrimaryContact());
    }

    private CustomerDtos.IdentityDocumentResponse toDocumentResponse(IdentityDocument document) {
        return new CustomerDtos.IdentityDocumentResponse(
            document.getId(),
            document.getDocType(),
            document.getDocNo(),
            document.getIssueDate(),
            document.getIssuePlace(),
            document.getExpiryDate(),
            document.getImageUrl(),
            document.getVerifiedStatus().name()
        );
    }

    private CustomerDtos.PassengerProfileResponse toPassengerResponse(PassengerProfile passenger) {
        return new CustomerDtos.PassengerProfileResponse(passenger.getId(), passenger.getFullName(), passenger.getDob(), passenger.getGender(), passenger.getNote());
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
