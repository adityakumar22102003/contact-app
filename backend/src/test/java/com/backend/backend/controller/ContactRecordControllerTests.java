package com.backend.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.backend.backend.entity.ContactRecord;
import com.backend.backend.service.ContactRecordService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ContactRecordControllerTests {

	@Mock
	private ContactRecordService service;

	@InjectMocks
	private ContactRecordController controller;

	@Test
	void findAllDelegatesToService() {
		ContactRecord record = createRecord(1L);
		when(service.findAll()).thenReturn(List.of(record));

		List<ContactRecord> result = controller.findAll();

		assertEquals(List.of(record), result);
		verify(service).findAll();
	}

	@Test
	void createDelegatesToService() {
		ContactRecord record = createRecord(null);
		ContactRecord created = createRecord(1L);
		when(service.create(record)).thenReturn(created);

		ContactRecord result = controller.create(record);

		assertEquals(created, result);
		verify(service).create(record);
	}

	@Test
	void updateDelegatesToService() {
		ContactRecord record = createRecord(null);
		ContactRecord updated = createRecord(1L);
		when(service.update(1L, record)).thenReturn(updated);

		ContactRecord result = controller.update(1L, record);

		assertEquals(updated, result);
		verify(service).update(1L, record);
	}

	@Test
	void deleteDelegatesToService() {
		controller.delete(1L);

		verify(service).delete(1L);
	}

	private ContactRecord createRecord(Long id) {
		ContactRecord record = new ContactRecord();
		record.setId(id);
		record.setName("Ada");
		record.setEmail("ada@example.com");
		record.setPhone("1234567890");
		record.setAddress("Test address");
		return record;
	}
}
