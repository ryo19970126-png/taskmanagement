package com.taskmanagement.repository;

import java.util.UUID;

import com.taskmanagement.entity.Card;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface CardRepository extends JpaRepository<Card, UUID> {
}
