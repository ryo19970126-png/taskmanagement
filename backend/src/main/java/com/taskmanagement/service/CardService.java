package com.taskmanagement.service;

import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.CardCreateRequest;
import com.taskmanagement.dto.CardResponse;
import com.taskmanagement.dto.CardUpdateRequest;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.entity.Card;
import com.taskmanagement.repository.BoardListRepository;
import com.taskmanagement.repository.CardRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cards;

	private final BoardListRepository lists;

	public CardService(CardRepository cards, BoardListRepository lists) {
		this.cards = cards;
		this.lists = lists;
	}

	// listId があればそのリストのカードだけ、なければ全件
	public List<CardResponse> findAll(UUID listId) {
		List<Card> found = (listId == null)
				? cards.findAllByOrderByList_PositionAscPositionAsc()
				: cards.findByList_IdOrderByPositionAsc(listId);
		return found.stream().map(CardResponse::from).toList();
	}

	// 書き込むので、クラスの readOnly を打ち消す
	@Transactional
	public CardResponse create(CardCreateRequest request) {
		BoardList list = lists.findById(request.listId())
				.filter(found -> !found.isArchived())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストが見つかりません"));

		Card card = new Card();
		card.setList(list);
		card.setTitle(request.title());
		card.setDescription(request.description());
		card.setDueDate(request.dueDate());
		card.setPriority(request.priority());
		// リストの末尾に置く。カードがないリストでは 1
		card.setPosition(cards.findFirstByList_IdOrderByPositionDesc(list.getId())
				.map(last -> last.getPosition() + 1)
				.orElse(1));
		return CardResponse.from(cards.save(card));
	}

	public CardResponse findById(UUID id) {
		return CardResponse.from(findCard(id));
	}

	// 取り出した entity を書き換えると、処理の終わりに UPDATE される。所属リストと並び順は変えない
	@Transactional
	public CardResponse update(UUID id, CardUpdateRequest request) {
		Card card = findCard(id);
		card.setTitle(request.title());
		card.setDescription(request.description());
		card.setDueDate(request.dueDate());
		card.setPriority(request.priority());
		return CardResponse.from(card);
	}

	private Card findCard(UUID id) {
		return cards.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "カードが見つかりません"));
	}
}
