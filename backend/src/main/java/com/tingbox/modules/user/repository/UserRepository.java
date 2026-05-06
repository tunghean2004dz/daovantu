package com.tingbox.modules.user.repository;

import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.domain.UserStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findWithRolesById(UUID id);

    @EntityGraph(attributePaths = {"roles"})
    @Query(
        value = """
            select distinct u
            from User u
            where (:keyword = ''
                or lower(u.fullName) like concat('%', :keyword, '%')
                or lower(u.email) like concat('%', :keyword, '%'))
            """,
        countQuery = """
            select count(u)
            from User u
            where (:keyword = ''
                or lower(u.fullName) like concat('%', :keyword, '%')
                or lower(u.email) like concat('%', :keyword, '%'))
            """
    )
    Page<User> findForAdmin(@Param("keyword") String keyword, Pageable pageable);

    boolean existsByEmailIgnoreCase(String email);

    @Query("""
        select distinct lower(u.email)
        from User u
        join u.roles r
        where r.code = :roleCode
          and u.status = :status
        """)
    List<String> findDistinctEmailsByRoleCodeAndStatus(
        @Param("roleCode") String roleCode,
        @Param("status") UserStatus status
    );
}
