package com.tingbox.modules.customer;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.customer.dto.CustomerDtos;
import com.tingbox.modules.customer.service.CustomerService;
import com.tingbox.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    @GetMapping
    public ApiResponse<List<CustomerDtos.CustomerSummaryResponse>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok("Customers loaded successfully.", customerService.listCustomers(principal));
    }

    @GetMapping("/{id}")
    public ApiResponse<CustomerDtos.CustomerResponse> detail(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return ApiResponse.ok("Customer loaded successfully.", customerService.getCustomer(principal, id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CustomerDtos.CustomerResponse> create(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody CustomerDtos.CustomerRequest request
    ) {
        return ApiResponse.created("Customer created successfully.", customerService.createCustomer(principal, request));
    }

    @PutMapping("/{id}")
    public ApiResponse<CustomerDtos.CustomerResponse> update(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody CustomerDtos.CustomerRequest request
    ) {
        return ApiResponse.ok("Customer updated successfully.", customerService.updateCustomer(principal, id, request));
    }

    @GetMapping("/{id}/contacts")
    public ApiResponse<List<CustomerDtos.CustomerContactResponse>> contacts(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return ApiResponse.ok("Customer contacts loaded successfully.", customerService.listContacts(principal, id));
    }

    @PostMapping("/{id}/contacts")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CustomerDtos.CustomerContactResponse> createContact(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody CustomerDtos.CustomerContactRequest request
    ) {
        return ApiResponse.created("Customer contact created successfully.", customerService.createContact(principal, id, request));
    }

    @PutMapping("/{id}/contacts/{contactId}")
    public ApiResponse<CustomerDtos.CustomerContactResponse> updateContact(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @PathVariable UUID contactId,
        @Valid @RequestBody CustomerDtos.CustomerContactRequest request
    ) {
        return ApiResponse.ok("Customer contact updated successfully.", customerService.updateContact(principal, id, contactId, request));
    }

    @DeleteMapping("/{id}/contacts/{contactId}")
    public ApiResponse<Void> deleteContact(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @PathVariable UUID contactId) {
        customerService.deleteContact(principal, id, contactId);
        return ApiResponse.ok("Customer contact deleted successfully.", null);
    }

    @GetMapping("/{id}/documents")
    public ApiResponse<List<CustomerDtos.IdentityDocumentResponse>> documents(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return ApiResponse.ok("Customer documents loaded successfully.", customerService.listDocuments(principal, id));
    }

    @PostMapping("/{id}/documents")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CustomerDtos.IdentityDocumentResponse> createDocument(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody CustomerDtos.IdentityDocumentRequest request
    ) {
        return ApiResponse.created("Customer document created successfully.", customerService.createDocument(principal, id, request));
    }

    @PutMapping("/{id}/documents/{docId}")
    public ApiResponse<CustomerDtos.IdentityDocumentResponse> updateDocument(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @PathVariable UUID docId,
        @Valid @RequestBody CustomerDtos.IdentityDocumentRequest request
    ) {
        return ApiResponse.ok("Customer document updated successfully.", customerService.updateDocument(principal, id, docId, request));
    }

    @PostMapping("/{id}/documents/{docId}/verify")
    public ApiResponse<CustomerDtos.IdentityDocumentResponse> verifyDocument(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @PathVariable UUID docId
    ) {
        return ApiResponse.ok("Customer document verified successfully.", customerService.verifyDocument(principal, id, docId));
    }

    @DeleteMapping("/{id}/documents/{docId}")
    public ApiResponse<Void> deleteDocument(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @PathVariable UUID docId) {
        customerService.deleteDocument(principal, id, docId);
        return ApiResponse.ok("Customer document deleted successfully.", null);
    }

    @GetMapping("/{id}/passengers")
    public ApiResponse<List<CustomerDtos.PassengerProfileResponse>> passengers(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return ApiResponse.ok("Passenger profiles loaded successfully.", customerService.listPassengers(principal, id));
    }

    @PostMapping("/{id}/passengers")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CustomerDtos.PassengerProfileResponse> createPassenger(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody CustomerDtos.PassengerProfileRequest request
    ) {
        return ApiResponse.created("Passenger profile created successfully.", customerService.createPassenger(principal, id, request));
    }

    @PutMapping("/{id}/passengers/{passengerId}")
    public ApiResponse<CustomerDtos.PassengerProfileResponse> updatePassenger(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @PathVariable UUID passengerId,
        @Valid @RequestBody CustomerDtos.PassengerProfileRequest request
    ) {
        return ApiResponse.ok("Passenger profile updated successfully.", customerService.updatePassenger(principal, id, passengerId, request));
    }

    @DeleteMapping("/{id}/passengers/{passengerId}")
    public ApiResponse<Void> deletePassenger(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id, @PathVariable UUID passengerId) {
        customerService.deletePassenger(principal, id, passengerId);
        return ApiResponse.ok("Passenger profile deleted successfully.", null);
    }

    @GetMapping("/{id}/activities")
    public ApiResponse<List<CustomerDtos.ActivityResponse>> activities(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return ApiResponse.ok("Customer activities loaded successfully.", customerService.listActivities(principal, id));
    }
}
