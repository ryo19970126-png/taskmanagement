package com.taskmanagement.dto;

import java.util.UUID;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

// カードを移動するときに受け取る形。position は移動先のリストで上から何番目か(1 始まり)
public record CardMoveRequest(
		@NotNull UUID listId,
		@NotNull @Min(1) Integer position) {
}
