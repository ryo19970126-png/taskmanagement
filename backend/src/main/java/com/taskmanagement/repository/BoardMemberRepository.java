package com.taskmanagement.repository;

import com.taskmanagement.entity.BoardMember;
import com.taskmanagement.entity.BoardMemberId;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface BoardMemberRepository extends JpaRepository<BoardMember, BoardMemberId> {
}
