package com.backend.backend.repository;

import com.backend.backend.entity.ContactRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactRecordRepository extends JpaRepository<ContactRecord, Long> {
}
