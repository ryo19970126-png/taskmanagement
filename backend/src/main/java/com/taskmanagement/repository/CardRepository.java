package com.taskmanagement.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.taskmanagement.entity.Card;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface CardRepository extends JpaRepository<Card, UUID> {

	// メソッド名から SQL が作られる。リストの並び順、次にカードの並び順（昇順）
	List<Card> findAllByOrderByList_PositionAscPositionAsc();

	// 指定したリストのカードを、並び順（昇順）で取る
	List<Card> findByList_IdOrderByPositionAsc(UUID listId);

	// 指定したリストで、並び順が最後のカードを取る
	Optional<Card> findFirstByList_IdOrderByPositionDesc(UUID listId);
}
