package com.backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.backend.backend.entity.ContactRecord;
import com.backend.backend.repository.ContactRecordRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class ContactRecordServiceTests {

	@Mock
	private ContactRecordRepository repository;

	@InjectMocks
	private ContactRecordService service;

	@Test
	void findAllReturnsRecordsInDescendingIdOrder() {
		ContactRecord record = createRecord(1L, "Ada");
		when(repository.findAll(Sort.by(Sort.Direction.DESC, "id"))).thenReturn(List.of(record));

		List<ContactRecord> result = service.findAll();

		assertEquals(List.of(record), result);
		verify(repository).findAll(Sort.by(Sort.Direction.DESC, "id"));
	}

	@Test
	void createClearsIdAndSavesRecord() {
		ContactRecord record = createRecord(99L, "Ada");
		ContactRecord saved = createRecord(1L, "Ada");
		when(repository.save(record)).thenReturn(saved);

		ContactRecord result = service.create(record);

		assertEquals(saved, result);
		assertEquals(null, record.getId());
		verify(repository).save(record);
	}

	@Test
	void updateChangesAndSavesExistingRecord() {
		ContactRecord existing = createRecord(1L, "Old Name");
		ContactRecord update = createRecord(null, "New Name");
		update.setEmail("new@example.com");
		update.setPhone("9876543210");
		update.setAddress("New address");
		when(repository.findById(1L)).thenReturn(Optional.of(existing));
		when(repository.save(existing)).thenReturn(existing);

		ContactRecord result = service.update(1L, update);

		assertEquals("New Name", result.getName());
		assertEquals("new@example.com", result.getEmail());
		assertEquals("9876543210", result.getPhone());
		assertEquals("New address", result.getAddress());
		verify(repository).save(existing);
	}

	@Test
	void updateThrowsNotFoundForMissingRecord() {
		when(repository.findById(42L)).thenReturn(Optional.empty());

		ResponseStatusException exception =
				assertThrows(ResponseStatusException.class, () -> service.update(42L, createRecord(null, "Ada")));

		assertEquals(404, exception.getStatusCode().value());
		verify(repository, never()).save(any());
	}

	@Test
	void deleteDeletesExistingRecord() {
		when(repository.existsById(1L)).thenReturn(true);

		service.delete(1L);

		verify(repository).deleteById(1L);
	}

	@Test
	void deleteThrowsNotFoundForMissingRecord() {
		when(repository.existsById(42L)).thenReturn(false);

		ResponseStatusException exception =
				assertThrows(ResponseStatusException.class, () -> service.delete(42L));

		assertEquals(404, exception.getStatusCode().value());
		verify(repository, never()).deleteById(any());
	}

	private ContactRecord createRecord(Long id, String name) {
		ContactRecord record = new ContactRecord();
		record.setId(id);
		record.setName(name);
		record.setEmail("ada@example.com");
		record.setPhone("1234567890");
		record.setAddress("Test address");
		return record;
	}
}
