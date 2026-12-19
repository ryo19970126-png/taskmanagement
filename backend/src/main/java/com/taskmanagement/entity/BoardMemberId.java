package com.taskmanagement.entity;

import java.io.Serializable;
import java.util.UUID;

import jakarta.persistence.Embeddable;

// board_members は「ボード + ユーザー」の2列で1件を区別する（複合主キー）
@Embeddable
public record BoardMemberId(UUID boardId, UUID userId) implements Serializable {
}
