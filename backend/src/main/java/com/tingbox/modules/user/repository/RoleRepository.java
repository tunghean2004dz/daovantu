package com.tingbox.modules.user.repository;

import com.tingbox.modules.user.domain.Role;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoleRepository extends JpaRepository<Role, UUID> {

    Optional<Role> findByCode(String code);

    List<Role> findByCodeIn(Collection<String> codes);

    boolean existsByCode(String code);

    @Query("""
        select count(u) from User u
        join u.roles r
        where r.id = :roleId
        """)
    long countAssignedUsers(@Param("roleId") UUID roleId);
}
