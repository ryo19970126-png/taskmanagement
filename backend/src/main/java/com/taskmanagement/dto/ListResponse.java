package com.taskmanagement.dto;

import java.util.UUID;

import com.taskmanagement.entity.BoardList;

// API が返すリストの形。画面に必要な項目だけを持つ
public record ListResponse(
		UUID id,
		UUID boardId,
		String title,
		int position) {

	public static ListResponse from(BoardList list) {
		return new ListResponse(
				list.getId(),
				list.getBoard().getId(),
				list.getTitle(),
				list.getPosition());
	}
}
