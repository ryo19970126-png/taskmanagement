package com.taskmanagement.controller;

import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.ListResponse;
import com.taskmanagement.service.ListService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lists")
public class ListController {

	private final ListService listService;

	public ListController(ListService listService) {
		this.listService = listService;
	}

	// GET /api/lists または GET /api/lists?boardId=...
	@GetMapping
	public List<ListResponse> list(@RequestParam(required = false) UUID boardId) {
		return listService.findAll(boardId);
	}
}
