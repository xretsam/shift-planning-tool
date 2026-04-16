package com.example.shiftplanningtool.shift.assignment.listener;

import com.example.shiftplanningtool.shift.assignment.AssignmentConsistencyService;
import com.example.shiftplanningtool.user.contract.event.ContractChangedEvent;
import com.example.shiftplanningtool.user.event.UserDeactivatedEvent;
import com.example.shiftplanningtool.user.event.UserDepartmentChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class AssignmentConsistencyEventListener {

    private final AssignmentConsistencyService assignmentConsistencyService;

    @TransactionalEventListener
    public void onUserDeactivated(UserDeactivatedEvent event) {
        assignmentConsistencyService.revalidateFutureAssignmentsForUser(event.userId());
    }

    @TransactionalEventListener
    public void onUserDepartmentChanged(UserDepartmentChangedEvent event) {
        assignmentConsistencyService.revalidateFutureAssignmentsForUser(event.userId());
    }

    @TransactionalEventListener
    public void onContractChanged(ContractChangedEvent event) {
        assignmentConsistencyService.revalidateFutureAssignmentsForUser(event.userId());
    }
}