package com.taskmanagement.dto;

import java.time.LocalDate;
import java.util.UUID;

import com.taskmanagement.entity.Card;
import com.taskmanagement.entity.Priority;

// API が返すカードの形。entity をそのまま返すと、関連するユーザーの情報まで出てしまうので、返す項目だけを持つ
public record CardResponse(
		UUID id,
		UUID listId,
		String title,
		String description,
		LocalDate dueDate,
		Priority priority,
		int position) {

	public static CardResponse from(Card card) {
		return new CardResponse(
				card.getId(),
				card.getList().getId(),
				card.getTitle(),
				card.getDescription(),
				card.getDueDate(),
				card.getPriority(),
				card.getPosition());
	}
}
