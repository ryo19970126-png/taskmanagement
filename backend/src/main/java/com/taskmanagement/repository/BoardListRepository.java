package com.taskmanagement.repository;

import java.util.UUID;

import com.taskmanagement.entity.BoardList;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface BoardListRepository extends JpaRepository<BoardList, UUID> {
}
