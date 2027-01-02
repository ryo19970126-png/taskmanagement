package com.taskmanagement.controller;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.CardCreateRequest;
import com.taskmanagement.dto.CardMoveRequest;
import com.taskmanagement.dto.CardResponse;
import com.taskmanagement.dto.CardUpdateRequest;
import com.taskmanagement.service.CardService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cards")
public class CardController {

	private final CardService cardService;

	public CardController(CardService cardService) {
		this.cardService = cardService;
	}

	// GET /api/cards または GET /api/cards?listId=...
	@GetMapping
	public List<CardResponse> list(@RequestParam(required = false) UUID listId) {
		return cardService.findAll(listId);
	}

	// GET /api/cards/{id}。UUID の形でなければ Spring が 400 を返す
	@GetMapping("/{id}")
	public CardResponse get(@PathVariable UUID id) {
		return cardService.findById(id);
	}

	// POST /api/cards。入力の誤りは 400、作れたら 201 と作ったカードを返す
	@PostMapping
	public ResponseEntity<CardResponse> create(@Valid @RequestBody CardCreateRequest request) {
		CardResponse created = cardService.create(request);
		return ResponseEntity.created(URI.create("/api/cards/" + created.id())).body(created);
	}

	// PUT /api/cards/{id}。タイトル・説明・期限日・優先度をまとめて置き換える
	@PutMapping("/{id}")
	public CardResponse update(@PathVariable UUID id, @Valid @RequestBody CardUpdateRequest request) {
		return cardService.update(id, request);
	}

	// PATCH /api/cards/{id}/move。所属リストと並び順を変える
	@PatchMapping("/{id}/move")
	public CardResponse move(@PathVariable UUID id, @Valid @RequestBody CardMoveRequest request) {
		return cardService.move(id, request);
	}

	// DELETE /api/cards/{id}。成功は 204(返す中身はない)
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable UUID id) {
		cardService.delete(id);
	}
}
