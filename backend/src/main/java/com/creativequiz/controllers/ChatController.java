package com.creativequiz.controllers;

import com.creativequiz.dto.ChatMessageDTO;
import com.creativequiz.models.ChatMessage;
import com.creativequiz.models.User;
import com.creativequiz.repository.ChatMessageRepository;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private UserRepository userRepository;

    @MessageMapping("/chat.sendMessage")
    @Transactional
    public void sendMessage(@Payload Map<String, String> payload, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        User sender = userRepository.findById(userDetails.getId()).orElseThrow();
        
        String content = payload.get("content");
        String recipientIdStr = payload.get("recipientId");
        Long companyId = userDetails.getCompanyId();
        
        if (recipientIdStr == null || recipientIdStr.equals("admin")) {
            ChatMessage message = new ChatMessage(sender, null, content);
            chatMessageRepository.save(message);
            // Route to company-specific channel or public channel
            if (companyId != null) {
                messagingTemplate.convertAndSend("/topic/company." + companyId + ".messages", new ChatMessageDTO(message));
            } else {
                messagingTemplate.convertAndSend("/topic/admin.messages", new ChatMessageDTO(message));
            }
        } else {
            Long recipientId = Long.parseLong(recipientIdStr);
            User recipient = userRepository.findById(recipientId).orElseThrow();
            ChatMessage message = new ChatMessage(sender, recipient, content);
            chatMessageRepository.save(message);
            messagingTemplate.convertAndSendToUser(
                    recipient.getUsername(),
                    "/queue/messages",
                    new ChatMessageDTO(message)
            );
        }
    }

    @PostMapping("/api/chat/send")
    @Transactional
    public ResponseEntity<?> sendMessageRest(@RequestBody Map<String, String> payload, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        User sender = userRepository.findById(userDetails.getId()).orElseThrow();

        String content = payload.get("content");
        String recipientIdStr = payload.get("recipientId");
        Long companyId = userDetails.getCompanyId();

        if (recipientIdStr == null || recipientIdStr.equals("admin")) {
            ChatMessage message = new ChatMessage(sender, null, content);
            chatMessageRepository.save(message);
            // Route to company-specific channel or public channel
            if (companyId != null) {
                messagingTemplate.convertAndSend("/topic/company." + companyId + ".messages", new ChatMessageDTO(message));
            } else {
                messagingTemplate.convertAndSend("/topic/admin.messages", new ChatMessageDTO(message));
            }
        } else {
            Long recipientId = Long.parseLong(recipientIdStr);
            User recipient = userRepository.findById(recipientId).orElseThrow();
            ChatMessage message = new ChatMessage(sender, recipient, content);
            chatMessageRepository.save(message);
            messagingTemplate.convertAndSendToUser(
                    recipient.getUsername(), "/queue/messages", new ChatMessageDTO(message)
            );
        }
        return ResponseEntity.ok(Map.of("status", "sent"));
    }

    @GetMapping("/api/chat/history/{withUserId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getChatHistory(@PathVariable String withUserId, Authentication authentication) {
        UserDetailsImpl currentUserDetails = (UserDetailsImpl) authentication.getPrincipal();
        User currentUser = userRepository.findById(currentUserDetails.getId()).orElseThrow();
        boolean isCurrentUserAdmin = currentUser.getRole().equals("ROLE_ADMIN");

        List<ChatMessage> history;
        if (withUserId.equals("admin")) {
            history = chatMessageRepository.findUserAdminConversation(currentUser.getId());
        } else {
            User withUser = userRepository.findById(Long.parseLong(withUserId)).orElseThrow();
            if (currentUser.getRole().equals("ROLE_COMPANY_ADMIN")) {
                Long adminComp = currentUser.getCompany() != null ? currentUser.getCompany().getId() : null;
                Long userComp = withUser.getCompany() != null ? withUser.getCompany().getId() : null;
                if (adminComp == null || !adminComp.equals(userComp)) {
                    return ResponseEntity.status(403).body(Map.of("error", "Unauthorized access to chat history"));
                }
            } else if (currentUser.getRole().equals("ROLE_ADMIN")) {
                if (withUser.getCompany() != null) {
                    return ResponseEntity.status(403).body(Map.of("error", "Super Admin cannot view private company chats"));
                }
            }
            history = chatMessageRepository.findUserAdminConversation(withUser.getId());
        }
        List<ChatMessageDTO> dtos = history.stream().map(ChatMessageDTO::new).collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/api/chat/admin/conversations")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY_ADMIN')")
    public ResponseEntity<?> getAdminConversations(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        User currentUser = userRepository.findById(userDetails.getId()).orElseThrow();
        
        List<User> users;
        if (currentUser.getRole().equals("ROLE_COMPANY_ADMIN")) {
            Long companyId = currentUser.getCompany() != null ? currentUser.getCompany().getId() : null;
            if (companyId != null) {
                users = chatMessageRepository.findUsersWhoMessagedAdminByCompanyId(companyId);
            } else {
                users = java.util.Collections.emptyList();
            }
        } else {
            users = chatMessageRepository.findUsersWhoMessagedAdmin();
        }
        return ResponseEntity.ok(users);
    }

    /** Mark all messages from a sender as read when receiver opens the chat */
    @PutMapping("/api/chat/read/{withUserId}")
    @Transactional
    public ResponseEntity<?> markAsRead(@PathVariable String withUserId, Authentication authentication) {
        UserDetailsImpl currentUserDetails = (UserDetailsImpl) authentication.getPrincipal();
        User currentUser = userRepository.findById(currentUserDetails.getId()).orElseThrow();

        List<ChatMessage> history;
        if (withUserId.equals("admin")) {
            history = chatMessageRepository.findUserAdminConversation(currentUser.getId());
        } else {
            User withUser = userRepository.findById(Long.parseLong(withUserId)).orElseThrow();
            history = chatMessageRepository.findUserAdminConversation(withUser.getId());
        }

        // Mark unread messages sent TO currentUser as read
        int count = 0;
        for (ChatMessage msg : history) {
            boolean sentToMe = (msg.getRecipient() != null && msg.getRecipient().getId().equals(currentUser.getId()))
                    || (msg.getRecipient() == null && currentUser.getRole().equals("ROLE_ADMIN"));
            if (sentToMe && !msg.isRead()) {
                msg.setRead(true);
                chatMessageRepository.save(msg);
                count++;
            }
        }
        return ResponseEntity.ok(Map.of("markedRead", count));
    }

    /** Recall/unsend a message – only the original sender can do this */
    @PutMapping("/api/chat/recall/{messageId}")
    @Transactional
    public ResponseEntity<?> recallMessage(@PathVariable Long messageId, Authentication authentication) {
        UserDetailsImpl currentUserDetails = (UserDetailsImpl) authentication.getPrincipal();
        User currentUser = userRepository.findById(currentUserDetails.getId()).orElseThrow();

        ChatMessage msg = chatMessageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));

        if (!msg.getSender().getId().equals(currentUser.getId())) {
            return ResponseEntity.status(403).body(Map.of("error", "Bạn không thể thu hồi tin nhắn này"));
        }

        msg.setRecalled(true);
        chatMessageRepository.save(msg);

        // Notify the other side via WebSocket
        if (msg.getRecipient() == null) {
            // Sent to admin team → broadcast to all admins
            messagingTemplate.convertAndSend("/topic/admin.messages", Map.of("recalledId", messageId));
        } else {
            // Sent to a specific user → notify that user
            messagingTemplate.convertAndSendToUser(
                msg.getRecipient().getUsername(),
                "/queue/messages",
                Map.of("recalledId", messageId)
            );
        }

        return ResponseEntity.ok(Map.of("status", "recalled", "messageId", messageId));
    }
}
