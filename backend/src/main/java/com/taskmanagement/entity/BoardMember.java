package com.taskmanagement.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "board_members")
public class BoardMember {

	@EmbeddedId
	private BoardMemberId id;

	@MapsId("boardId")
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "board_id", nullable = false)
	private Board board;

	@MapsId("userId")
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false)
	private User user;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private BoardRole role;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant joinedAt;

	// JPA が使う
	protected BoardMember() {
	}

	public BoardMember(Board board, User user, BoardRole role) {
		this.id = new BoardMemberId(board.getId(), user.getId());
		this.board = board;
		this.user = user;
		this.role = role;
	}

	public BoardMemberId getId() {
		return id;
	}

	public Board getBoard() {
		return board;
	}

	public User getUser() {
		return user;
	}

	public BoardRole getRole() {
		return role;
	}

	public void setRole(BoardRole role) {
		this.role = role;
	}

	public Instant getJoinedAt() {
		return joinedAt;
	}
}
