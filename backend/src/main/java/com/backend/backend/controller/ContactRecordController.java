package com.backend.backend.controller;

import com.backend.backend.entity.ContactRecord;
import com.backend.backend.service.ContactRecordService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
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
@RequestMapping("/api/records")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:3000" })
public class ContactRecordController {

	private final ContactRecordService service;

	public ContactRecordController(ContactRecordService service) {
		this.service = service;
	}

	@GetMapping
	public List<ContactRecord> findAll() {
		return service.findAll();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public ContactRecord create(@RequestBody ContactRecord record) {
		return service.create(record);
	}

	@PutMapping("/{id}")
	public ContactRecord update(@PathVariable Long id, @RequestBody ContactRecord record) {
		return service.update(id, record);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		service.delete(id);
	}
}
