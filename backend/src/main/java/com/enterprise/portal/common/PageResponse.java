package com.enterprise.portal.common;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/**
 * ONE PAGE of results, plus what Angular needs to draw the "Previous / Next" buttons:
 *
 *   {
 *     "content": [ ...20 employees... ],
 *     "page": 0,              <- which page this is (counting starts at 0, like array positions)
 *     "size": 20,             <- how many rows per page
 *     "totalElements": 1000,  <- how many rows exist in total
 *     "totalPages": 50        <- 1000 / 20
 *   }
 *
 * Why our own record instead of sending Spring's Page object directly? Page has many extra
 * fields (pageable, sort, numberOfElements...) and Spring itself warns that its JSON shape may
 * change between versions. This record is small and stays exactly the way we wrote it.
 */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    /**
     * Builds a PageResponse from Spring's Page, converting each row on the way
     * (e.g. EmployeeEntity -> Employee with EmployeeEntity::toDto).
     */
    public static <E, T> PageResponse<T> from(Page<E> page, Function<E, T> convert) {
        return new PageResponse<>(
                page.getContent().stream().map(convert).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
