package com.taskmanagement.repository;

import java.util.UUID;

import com.taskmanagement.entity.Comment;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface CommentRepository extends JpaRepository<Comment, UUID> {
}
