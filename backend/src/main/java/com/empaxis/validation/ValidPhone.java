package com.empaxis.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = ValidPhoneValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPhone {
    String message() default "Phone number may only contain digits, spaces, +, -, and parentheses";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
