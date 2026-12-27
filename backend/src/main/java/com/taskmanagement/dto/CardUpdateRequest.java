package com.taskmanagement.dto;

import java.time.LocalDate;

import com.taskmanagement.entity.Priority;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// カードを直すときに受け取る形。全項目を置き換えるので、省略した項目は空になる
public record CardUpdateRequest(
		@NotBlank @Size(max = 255) String title,
		String description,
		LocalDate dueDate,
		Priority priority) {

	// 空白の扱いは CardCreateRequest と同じ
	public CardUpdateRequest {
		title = (title == null) ? null : title.strip();
		description = (description == null || description.isBlank()) ? null : description;
	}
}
