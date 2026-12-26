package com.taskmanagement.dto;

import java.time.LocalDate;
import java.util.UUID;

import com.taskmanagement.entity.Priority;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// カードを作るときに受け取る形。listId と title 以外は省略できる
public record CardCreateRequest(
		@NotNull UUID listId,
		@NotBlank @Size(max = 255) String title,
		String description,
		LocalDate dueDate,
		Priority priority) {

	// 検査の前に前後の空白を除く。strip() は全角の空白も除く
	public CardCreateRequest {
		title = (title == null) ? null : title.strip();
		// 説明は改行や字下げを残す。空白だけなら、入力なしとする
		description = (description == null || description.isBlank()) ? null : description;
	}
}
