package com.taskmanagement.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// カードを作るときに受け取る形。説明・期限日・優先度は詳細編集で扱う
public record CardCreateRequest(
		@NotNull UUID listId,
		@NotBlank @Size(max = 255) String title) {

	// 検査の前に前後の空白を除く。strip() は全角の空白も除く
	public CardCreateRequest {
		title = (title == null) ? null : title.strip();
	}
}
