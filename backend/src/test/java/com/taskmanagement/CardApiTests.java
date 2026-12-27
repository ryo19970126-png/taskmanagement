package com.taskmanagement;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.taskmanagement.entity.Board;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.entity.Card;
import com.taskmanagement.entity.Priority;
import com.taskmanagement.entity.User;
import com.taskmanagement.repository.BoardListRepository;
import com.taskmanagement.repository.BoardRepository;
import com.taskmanagement.repository.CardRepository;
import com.taskmanagement.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

// サーバーは起動せず、Controller から本物の DB までを通して確かめる。
// @Transactional なので、テストで作ったデータは終了時に取り消される。
// 開発 DB にテストデータが入っていても影響されないよう、自分で作ったリストで絞って確かめる
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CardApiTests {

	@Autowired MockMvc mockMvc;
	@Autowired UserRepository users;
	@Autowired BoardRepository boards;
	@Autowired BoardListRepository lists;
	@Autowired CardRepository cards;
	@Autowired EntityManager entityManager;

	BoardList list;
	Card full;
	Card empty;

	@BeforeEach
	void setUp() {
		User user = new User();
		user.setName("テスト");
		user.setEmail("card-api-test@example.com");
		users.save(user);

		Board board = new Board();
		board.setTitle("ボード");
		board.setOwner(user);
		boards.save(board);

		list = new BoardList();
		list.setBoard(board);
		list.setTitle("リスト");
		lists.save(list);

		// 保存する順と position の順をわざと逆にして、並び替えを確かめる
		empty = new Card();
		empty.setList(list);
		empty.setTitle("任意項目なし");
		empty.setPosition(2);
		cards.save(empty);

		full = new Card();
		full.setList(list);
		full.setTitle("全項目あり");
		full.setDescription("説明");
		full.setDueDate(LocalDate.of(2026, 12, 31));
		full.setPriority(Priority.high);
		full.setPosition(1);
		cards.save(full);

		entityManager.flush();
		entityManager.clear();
	}

	@Test
	void listIsFilteredByListIdAndSortedByPosition() throws Exception {
		mockMvc.perform(get("/api/cards").param("listId", list.getId().toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].title").value("全項目あり"))
				.andExpect(jsonPath("$[1].title").value("任意項目なし"));
	}

	@Test
	void listWithoutFilterContainsSavedCards() throws Exception {
		mockMvc.perform(get("/api/cards"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[?(@.id == '" + full.getId() + "')]").exists())
				.andExpect(jsonPath("$[?(@.id == '" + empty.getId() + "')]").exists());
	}

	@Test
	void getsOneCard() throws Exception {
		mockMvc.perform(get("/api/cards/" + full.getId()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(full.getId().toString()))
				.andExpect(jsonPath("$.listId").value(list.getId().toString()))
				.andExpect(jsonPath("$.title").value("全項目あり"))
				.andExpect(jsonPath("$.description").value("説明"))
				.andExpect(jsonPath("$.dueDate").value("2026-12-31"))
				.andExpect(jsonPath("$.priority").value("high"))
				.andExpect(jsonPath("$.position").value(1));
	}

	@Test
	void optionalFieldsAreNull() throws Exception {
		mockMvc.perform(get("/api/cards/" + empty.getId()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.description").doesNotExist())
				.andExpect(jsonPath("$.dueDate").doesNotExist())
				.andExpect(jsonPath("$.priority").doesNotExist());
	}

	@Test
	void unknownIdReturns404() throws Exception {
		mockMvc.perform(get("/api/cards/" + UUID.randomUUID()))
				.andExpect(status().isNotFound());
	}

	@Test
	void malformedIdReturns400() throws Exception {
		mockMvc.perform(get("/api/cards/abc"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void createsCardAtEndOfList() throws Exception {
		String location = postCard(list.getId(), "  新しいカード　")
				.andExpect(status().isCreated())
				.andExpect(header().exists("Location"))
				.andExpect(jsonPath("$.listId").value(list.getId().toString()))
				.andExpect(jsonPath("$.title").value("新しいカード"))
				.andExpect(jsonPath("$.position").value(3))
				.andReturn().getResponse().getHeader("Location");

		// いったん DB に書き出してから読み直し、保存されたことを確かめる
		entityManager.flush();
		entityManager.clear();
		Card saved = cards.findById(UUID.fromString(location.substring("/api/cards/".length()))).orElseThrow();
		assertEquals("新しいカード", saved.getTitle());
		assertEquals(3, saved.getPosition());
	}

	@Test
	void createsCardWithAllFields() throws Exception {
		String location = postJson("{\"listId\":\"" + list.getId() + "\",\"title\":\"詳細あり\","
				+ "\"description\":\"1行目\\n2行目\",\"dueDate\":\"2027-01-31\",\"priority\":\"medium\"}")
				.andExpect(status().isCreated())
				.andReturn().getResponse().getHeader("Location");

		entityManager.flush();
		entityManager.clear();
		Card saved = cards.findById(UUID.fromString(location.substring("/api/cards/".length()))).orElseThrow();
		assertEquals("1行目\n2行目", saved.getDescription());
		assertEquals(LocalDate.of(2027, 1, 31), saved.getDueDate());
		assertEquals(Priority.medium, saved.getPriority());
	}

	@Test
	void omittedOrBlankDetailsAreNull() throws Exception {
		postJson("{\"listId\":\"" + list.getId() + "\",\"title\":\"x\",\"description\":\"  \"}")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.description").doesNotExist())
				.andExpect(jsonPath("$.dueDate").doesNotExist())
				.andExpect(jsonPath("$.priority").doesNotExist());
	}

	@Test
	void invalidDueDateOrPriorityReturns400() throws Exception {
		for (String field : new String[] { "\"dueDate\":\"2027-02-30\"", "\"priority\":\"urgent\"" }) {
			postJson("{\"listId\":\"" + list.getId() + "\",\"title\":\"x\"," + field + "}")
					.andExpect(status().isBadRequest());
		}
	}

	private ResultActions postJson(String body) throws Exception {
		return mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void firstCardInEmptyListGetsPosition1() throws Exception {
		cards.deleteAll(cards.findByList_IdOrderByPositionAsc(list.getId()));

		postCard(list.getId(), "最初のカード")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.position").value(1));
	}

	@Test
	void blankOrTooLongTitleReturns400() throws Exception {
		for (String title : new String[] { "", "   ", "　", "a".repeat(256) }) {
			postCard(list.getId(), title).andExpect(status().isBadRequest());
		}
		postCard(list.getId(), "a".repeat(255)).andExpect(status().isCreated());
	}

	@Test
	void missingFieldsReturn400() throws Exception {
		for (String body : new String[] { "{}", "{\"title\":\"x\"}", "{\"listId\":\"" + list.getId() + "\"}",
				"{\"listId\":\"abc\",\"title\":\"x\"}" }) {
			mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON).content(body))
					.andExpect(status().isBadRequest());
		}
	}

	@Test
	void unknownOrArchivedListReturns404() throws Exception {
		postCard(UUID.randomUUID(), "x").andExpect(status().isNotFound());

		lists.findById(list.getId()).orElseThrow().setArchived(true);
		postCard(list.getId(), "x").andExpect(status().isNotFound());
	}

	@Test
	void updatesAllFieldsWithoutMovingCard() throws Exception {
		putJson(full.getId(), "{\"title\":\"  直した　\",\"description\":\"1行目\\n2行目\","
				+ "\"dueDate\":\"2027-03-01\",\"priority\":\"low\"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("直した"))
				.andExpect(jsonPath("$.priority").value("low"));

		entityManager.flush();
		entityManager.clear();
		Card saved = cards.findById(full.getId()).orElseThrow();
		assertEquals("直した", saved.getTitle());
		assertEquals("1行目\n2行目", saved.getDescription());
		assertEquals(LocalDate.of(2027, 3, 1), saved.getDueDate());
		assertEquals(Priority.low, saved.getPriority());
		assertEquals(list.getId(), saved.getList().getId());
		assertEquals(1, saved.getPosition());
	}

	@Test
	void updateClearsOmittedOrBlankDetails() throws Exception {
		putJson(full.getId(), "{\"title\":\"x\",\"description\":\"  \",\"dueDate\":null}")
				.andExpect(status().isOk());

		entityManager.flush();
		entityManager.clear();
		Card saved = cards.findById(full.getId()).orElseThrow();
		assertNull(saved.getDescription());
		assertNull(saved.getDueDate());
		assertNull(saved.getPriority());
	}

	@Test
	void invalidUpdateReturns400() throws Exception {
		for (String body : new String[] { "{}", "{\"title\":\"　\"}", "{\"title\":\"" + "a".repeat(256) + "\"}",
				"{\"title\":\"x\",\"dueDate\":\"2027-02-30\"}", "{\"title\":\"x\",\"priority\":\"urgent\"}" }) {
			putJson(full.getId(), body).andExpect(status().isBadRequest());
		}
	}

	@Test
	void updatingUnknownCardReturns404() throws Exception {
		putJson(UUID.randomUUID(), "{\"title\":\"x\"}").andExpect(status().isNotFound());
	}

	private ResultActions putJson(UUID id, String body) throws Exception {
		return mockMvc.perform(put("/api/cards/" + id).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	// full(1番目)、empty(2番目)の順に並んでいる
	@Test
	void reordersWithinList() throws Exception {
		moveCard(full.getId(), list.getId(), 2).andExpect(status().isOk())
				.andExpect(jsonPath("$.position").value(2));
		assertOrder(list, "任意項目なし", "全項目あり");

		moveCard(full.getId(), list.getId(), 1).andExpect(status().isOk());
		assertOrder(list, "全項目あり", "任意項目なし");
	}

	@Test
	void movesToEmptyListThenIntoMiddleAndEnd() throws Exception {
		BoardList other = saveList(list.getBoard());

		moveCard(full.getId(), other.getId(), 1).andExpect(status().isOk())
				.andExpect(jsonPath("$.listId").value(other.getId().toString()));
		assertOrder(other, "全項目あり");
		// 移動元は番号が詰まる
		assertOrder(list, "任意項目なし");

		postCard(other.getId(), "末尾").andExpect(status().isCreated());
		moveCard(empty.getId(), other.getId(), 2).andExpect(status().isOk());
		assertOrder(other, "全項目あり", "任意項目なし", "末尾");
		assertOrder(list);

		// 大きすぎる番号は末尾になる
		moveCard(full.getId(), other.getId(), 99).andExpect(status().isOk())
				.andExpect(jsonPath("$.position").value(3));
		assertOrder(other, "任意項目なし", "末尾", "全項目あり");
	}

	@Test
	void moveToUnavailableListReturns404() throws Exception {
		moveCard(full.getId(), UUID.randomUUID(), 1).andExpect(status().isNotFound());

		Board board = new Board();
		board.setTitle("別のボード");
		board.setOwner(users.findById(list.getBoard().getOwner().getId()).orElseThrow());
		boards.save(board);
		moveCard(full.getId(), saveList(board).getId(), 1).andExpect(status().isNotFound());

		BoardList archived = saveList(list.getBoard());
		archived.setArchived(true);
		moveCard(full.getId(), archived.getId(), 1).andExpect(status().isNotFound());

		moveCard(UUID.randomUUID(), list.getId(), 1).andExpect(status().isNotFound());
	}

	@Test
	void invalidMoveReturns400() throws Exception {
		moveCard(full.getId(), list.getId(), 0).andExpect(status().isBadRequest());
		for (String body : new String[] { "{}", "{\"position\":1}", "{\"listId\":\"" + list.getId() + "\"}" }) {
			mockMvc.perform(patch("/api/cards/" + full.getId() + "/move")
					.contentType(MediaType.APPLICATION_JSON).content(body))
					.andExpect(status().isBadRequest());
		}
	}

	private ResultActions moveCard(UUID id, UUID listId, int position) throws Exception {
		return mockMvc.perform(patch("/api/cards/" + id + "/move")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"listId\":\"" + listId + "\",\"position\":" + position + "}"));
	}

	private BoardList saveList(Board board) {
		BoardList other = new BoardList();
		other.setBoard(boards.findById(board.getId()).orElseThrow());
		other.setTitle("別のリスト");
		return lists.save(other);
	}

	// DB に書き出してから読み直し、並びと番号(1, 2, 3…)を確かめる
	private void assertOrder(BoardList target, String... titles) {
		entityManager.flush();
		entityManager.clear();
		List<Card> found = cards.findByList_IdOrderByPositionAsc(target.getId());
		assertEquals(List.of(titles), found.stream().map(Card::getTitle).toList());
		for (int i = 0; i < found.size(); i++) {
			assertEquals(i + 1, found.get(i).getPosition());
		}
	}

	// title には、JSON でエスケープが要る文字を使わないこと
	private ResultActions postCard(UUID listId, String title) throws Exception {
		return mockMvc.perform(post("/api/cards")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"listId\":\"" + listId + "\",\"title\":\"" + title + "\"}"));
	}
}
