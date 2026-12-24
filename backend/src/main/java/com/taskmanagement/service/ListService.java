package com.taskmanagement.service;

import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.ListResponse;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.repository.BoardListRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ListService {

	private final BoardListRepository lists;

	public ListService(BoardListRepository lists) {
		this.lists = lists;
	}

	// boardId があればそのボードのリストだけ、なければ全件。アーカイブ済みは返さない
	public List<ListResponse> findAll(UUID boardId) {
		List<BoardList> found = (boardId == null)
				? lists.findByArchivedFalseOrderByPositionAsc()
				: lists.findByBoard_IdAndArchivedFalseOrderByPositionAsc(boardId);
		return found.stream().map(ListResponse::from).toList();
	}
}
