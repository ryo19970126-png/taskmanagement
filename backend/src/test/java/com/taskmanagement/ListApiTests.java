package com.taskmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskmanagement.entity.Board;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.entity.User;
import com.taskmanagement.repository.BoardListRepository;
import com.taskmanagement.repository.BoardRepository;
import com.taskmanagement.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

// CardApiTests と同じく、Controller から本物の DB までを通して確かめる。データは終了時に取り消される
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ListApiTests {

	@Autowired MockMvc mockMvc;
	@Autowired UserRepository users;
	@Autowired BoardRepository boards;
	@Autowired BoardListRepository lists;
	@Autowired EntityManager entityManager;

	Board board;
	BoardList first;

	@BeforeEach
	void setUp() {
		User user = new User();
		user.setName("テスト");
		user.setEmail("list-api-test@example.com");
		users.save(user);

		board = saveBoard(user, "ボード");

		// 保存する順と position の順をわざと逆にして、並び替えを確かめる
		saveList(board, "2番目", 2, false);
		first = saveList(board, "1番目", 1, false);
		saveList(board, "アーカイブ済み", 3, true);
		// 別のボードのリストは、絞り込みで除かれる
		saveList(saveBoard(user, "別のボード"), "別ボードのリスト", 1, false);

		entityManager.flush();
		entityManager.clear();
	}

	@Test
	void listIsFilteredByBoardIdAndSortedByPosition() throws Exception {
		mockMvc.perform(get("/api/lists").param("boardId", board.getId().toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].id").value(first.getId().toString()))
				.andExpect(jsonPath("$[0].boardId").value(board.getId().toString()))
				.andExpect(jsonPath("$[0].title").value("1番目"))
				.andExpect(jsonPath("$[0].position").value(1))
				.andExpect(jsonPath("$[1].title").value("2番目"));
	}

	@Test
	void listWithoutFilterExcludesArchivedLists() throws Exception {
		mockMvc.perform(get("/api/lists"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[?(@.id == '" + first.getId() + "')]").exists())
				.andExpect(jsonPath("$[?(@.title == 'アーカイブ済み')]").isEmpty());
	}

	@Test
	void malformedBoardIdReturns400() throws Exception {
		mockMvc.perform(get("/api/lists").param("boardId", "abc"))
				.andExpect(status().isBadRequest());
	}

	private Board saveBoard(User owner, String title) {
		Board saved = new Board();
		saved.setTitle(title);
		saved.setOwner(owner);
		return boards.save(saved);
	}

	private BoardList saveList(Board target, String title, int position, boolean archived) {
		BoardList saved = new BoardList();
		saved.setBoard(target);
		saved.setTitle(title);
		saved.setPosition(position);
		saved.setArchived(archived);
		return lists.save(saved);
	}
}
