package com.taskmanagement.repository;

import java.util.List;
import java.util.UUID;

import com.taskmanagement.entity.BoardList;

import org.springframework.data.jpa.repository.JpaRepository;

// 保存・検索などのメソッドは JpaRepository から引き継ぐ
public interface BoardListRepository extends JpaRepository<BoardList, UUID> {

	// メソッド名から SQL が作られる。アーカイブしていないリストを、並び順（昇順）で取る
	List<BoardList> findByArchivedFalseOrderByPositionAsc();

	// 指定したボードの、アーカイブしていないリストを、並び順（昇順）で取る
	List<BoardList> findByBoard_IdAndArchivedFalseOrderByPositionAsc(UUID boardId);
}
