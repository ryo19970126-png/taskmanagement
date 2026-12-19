package com.taskmanagement;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.taskmanagement.entity.Board;
import com.taskmanagement.entity.BoardList;
import com.taskmanagement.entity.BoardMember;
import com.taskmanagement.entity.BoardRole;
import com.taskmanagement.entity.Card;
import com.taskmanagement.entity.Comment;
import com.taskmanagement.entity.Priority;
import com.taskmanagement.entity.User;
import com.taskmanagement.repository.BoardListRepository;
import com.taskmanagement.repository.BoardMemberRepository;
import com.taskmanagement.repository.BoardRepository;
import com.taskmanagement.repository.CardRepository;
import com.taskmanagement.repository.CommentRepository;
import com.taskmanagement.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

// @Transactional を付けたテストは、終了時に取り消されるのでデータが残らない
@SpringBootTest
@Transactional
class EntityMappingTests {

	@Autowired UserRepository users;
	@Autowired BoardRepository boards;
	@Autowired BoardListRepository lists;
	@Autowired CardRepository cards;
	@Autowired BoardMemberRepository members;
	@Autowired CommentRepository comments;
	@Autowired EntityManager entityManager;

	@Test
	void savesAndReadsAllEntities() {
		User user = new User();
		user.setName("テスト");
		user.setEmail("mapping-test@example.com");
		users.save(user);

		Board board = new Board();
		board.setTitle("ボード");
		board.setOwner(user);
		boards.save(board);

		BoardList list = new BoardList();
		list.setBoard(board);
		list.setTitle("リスト");
		lists.save(list);

		Card card = new Card();
		card.setList(list);
		card.setTitle("カード");
		card.setPriority(Priority.high);
		cards.save(card);

		BoardMember member = members.save(new BoardMember(board, user, BoardRole.owner));

		Comment comment = new Comment();
		comment.setCard(card);
		comment.setUser(user);
		comment.setBody("コメント");
		comments.save(comment);

		// SQL を DB に送り、手元のオブジェクトを捨てて読み直す
		entityManager.flush();
		entityManager.clear();

		Comment saved = comments.findById(comment.getId()).orElseThrow();
		assertEquals("ボード", saved.getCard().getList().getBoard().getTitle());
		assertEquals(Priority.high, saved.getCard().getPriority());
		assertEquals(BoardRole.owner, members.findById(member.getId()).orElseThrow().getRole());
	}
}
