package com.taskmanagement.service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.taskmanagement.dto.CardCreateRequest;
import com.taskmanagement.dto.CardMoveRequest;
import com.taskmanagement.dto.CardResponse;
import com.taskmanagement.dto.CardUpdateRequest;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.entity.Card;
import com.taskmanagement.entity.Priority;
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
		List<Card> ordered = new ArrayList<>(cards.findByList_IdOrderByPositionAsc(list.getId()));
		insertByPriority(ordered, card);
		renumber(ordered);
		return CardResponse.from(cards.save(card));
	}

	public CardResponse findById(UUID id) {
		return CardResponse.from(findCard(id));
	}

	// 取り出した entity を書き換えると、処理の終わりに UPDATE される。
	// 所属リストは変えない。並び順は、優先度が変わったときだけ変える
	@Transactional
	public CardResponse update(UUID id, CardUpdateRequest request) {
		Card card = findCard(id);
		card.setTitle(request.title());
		card.setDescription(request.description());
		card.setDueDate(request.dueDate());
		if (card.getPriority() != request.priority()) {
			card.setPriority(request.priority());
			List<Card> ordered = otherCards(card.getList(), card);
			insertByPriority(ordered, card);
			renumber(ordered);
		}
		return CardResponse.from(card);
	}

	// 移動元と移動先のカードの番号を、1, 2, 3… と振り直す。途中で失敗したら全部取り消される
	@Transactional
	public CardResponse move(UUID id, CardMoveRequest request) {
		Card card = findCard(id);
		BoardList source = card.getList();
		BoardList target = lists.findById(request.listId())
				.filter(found -> !found.isArchived())
				// 別のボードのリストには移動できない
				.filter(found -> found.getBoard().getId().equals(source.getBoard().getId()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "リストが見つかりません"));

		List<Card> targetCards = otherCards(target, card);
		// 末尾より大きい番号は、末尾にする
		targetCards.add(Math.min(request.position() - 1, targetCards.size()), card);
		card.setList(target);
		renumber(targetCards);
		if (!source.getId().equals(target.getId())) {
			renumber(otherCards(source, card));
		}
		return CardResponse.from(card);
	}

	// DB の行そのものを消す(物理削除)。残ったカードの番号は 1, 2, 3… と詰める
	@Transactional
	public void delete(UUID id) {
		Card card = findCard(id);
		renumber(otherCards(card.getList(), card));
		cards.delete(card);
	}

	// 自分より弱い優先度の最初のカードの上に入れる。なければ末尾。他のカードの順番は変えない。
	// 常に優先度順にするのではなく、追加と優先度の変更のときだけ位置を決める
	private void insertByPriority(List<Card> others, Card card) {
		int index = 0;
		while (index < others.size() && rank(others.get(index).getPriority()) <= rank(card.getPriority())) {
			index++;
		}
		others.add(index, card);
	}

	// 小さいほど強い。enum は high, medium, low の順に並んでいる。なしは一番弱い
	private int rank(Priority priority) {
		return (priority == null) ? Priority.values().length : priority.ordinal();
	}

	// リストにある、指定したカード以外のカード(並び順)
	private List<Card> otherCards(BoardList list, Card excluded) {
		List<Card> found = new ArrayList<>(cards.findByList_IdOrderByPositionAsc(list.getId()));
		found.removeIf(card -> card.getId().equals(excluded.getId()));
		return found;
	}

	private void renumber(List<Card> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).setPosition(i + 1);
		}
	}

	private Card findCard(UUID id) {
		return cards.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "カードが見つかりません"));
	}
}
