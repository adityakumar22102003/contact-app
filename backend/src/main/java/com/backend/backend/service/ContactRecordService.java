package com.backend.backend.service;

import com.backend.backend.entity.ContactRecord;
import com.backend.backend.repository.ContactRecordRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ContactRecordService {

	private final ContactRecordRepository repository;

	public ContactRecordService(ContactRecordRepository repository) {
		this.repository = repository;
	}

	public List<ContactRecord> findAll() {
		return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
	}

	public ContactRecord create(ContactRecord record) {
		record.setId(null);
		return repository.save(record);
	}

	public ContactRecord update(Long id, ContactRecord updatedRecord) {
		ContactRecord record = repository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found"));
		record.setName(updatedRecord.getName());
		record.setEmail(updatedRecord.getEmail());
		record.setPhone(updatedRecord.getPhone());
		record.setAddress(updatedRecord.getAddress());
		return repository.save(record);
	}

	public void delete(Long id) {
		if (!repository.existsById(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found");
		}
		repository.deleteById(id);
	}
}
