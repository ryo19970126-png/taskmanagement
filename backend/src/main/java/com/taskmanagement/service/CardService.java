package com.taskmanagement.service;

import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.CardResponse;
import com.taskmanagement.entity.Card;
import com.taskmanagement.repository.CardRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cards;

	public CardService(CardRepository cards) {
		this.cards = cards;
	}

	// listId があればそのリストのカードだけ、なければ全件
	public List<CardResponse> findAll(UUID listId) {
		List<Card> found = (listId == null)
				? cards.findAllByOrderByList_PositionAscPositionAsc()
				: cards.findByList_IdOrderByPositionAsc(listId);
		return found.stream().map(CardResponse::from).toList();
	}

	public CardResponse findById(UUID id) {
		return cards.findById(id)
				.map(CardResponse::from)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "カードが見つかりません"));
	}
}
