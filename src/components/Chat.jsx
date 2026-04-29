import { Component } from 'react';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const API_URL = 'http://localhost:7070/messages';

class Chat extends Component {
  constructor(props) {
    super(props);
    this.state = {
      messages: [],
      inputText: '',
      userId: this.getUserId(),
      loading: false,
      error: null
    };
    this.lastMessageId = 0;
    this.pollInterval = null;
    this.messagesEndRef = null;
    this.isFirstLoad = true;
    this.userColors = new Map();
  }

  getUserId() {
    let userId = localStorage.getItem('chatUserId');
    if (!userId) {
      userId = uuidv4();
      localStorage.setItem('chatUserId', userId);
    }
    return userId;
  }

  getUserColor(userId) {
    if (this.userColors.has(userId)) {
      return this.userColors.get(userId);
    }
    
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = ((hash << 5) - hash) + userId.charCodeAt(i);
      hash |= 0;
    }
    const hue = Math.abs(hash % 360);
    const saturation = 65;
    const lightness = 85;
    const color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
    
    this.userColors.set(userId, color);
    return color;
  }

  fetchMessages = async () => {
    try {
      const fromParam = this.isFirstLoad ? 0 : this.lastMessageId;
      const response = await axios.get(`${API_URL}?from=${fromParam}`);
      let newMessages = response.data;
      
      if (newMessages.length > 0) {
        if (this.isFirstLoad) {
          this.setState({ messages: newMessages });
          this.lastMessageId = newMessages[newMessages.length - 1].id;
          this.isFirstLoad = false;
        } else {
          const existingIds = new Set(this.state.messages.map(m => m.id));
          const uniqueNewMessages = newMessages.filter(m => !existingIds.has(m.id));
          
          if (uniqueNewMessages.length > 0) {
            this.setState(prevState => ({
              messages: [...prevState.messages, ...uniqueNewMessages]
            }));
            this.lastMessageId = uniqueNewMessages[uniqueNewMessages.length - 1].id;
            this.scrollToBottom();
          }
        }
      }
    } catch (error) {
      console.error('Ошибка', error);
      this.setState({ error: 'Ошибка' });
    }
  };

  sendMessage = async () => {
    const { inputText, userId } = this.state;
    
    if (!inputText.trim()) return;

    this.setState({ loading: true });
    try {
      await axios.post(API_URL, {
        id: 0,
        userId: userId,
        content: inputText
      });
      
      this.setState({ inputText: '', loading: false });
      await this.fetchMessages();
    } catch (error) {
      console.error('Ошибка', error);
      this.setState({ error: 'Ошибка', loading: false });
    }
  };

  handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.sendMessage();
    }
  };

  scrollToBottom = () => {
    if (this.messagesEndRef) {
      this.messagesEndRef.scrollIntoView({ behavior: 'smooth' });
    }
  };

  componentDidMount() {
    this.fetchMessages();
    this.pollInterval = setInterval(() => {
      this.fetchMessages();
    }, 2000);
  }

  componentWillUnmount() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  render() {
    const { messages, inputText, userId, loading, error } = this.state;

    return (
      <div className="chat-container">
        <div className="chat-header">
          <h2>Anonymous chat</h2>
          <div className="user-info">
            userId: <span className="user-id">{userId}</span>
          </div>
        </div>

        <div className="messages-area">
          {error && (
            <div className="error-message">
              {error}
              <button onClick={this.fetchMessages}>Повторить</button>
            </div>
          )}
          
          <div className="messages-list">
            {messages.length === 0 && (
              <div className="empty-state">Нет сообщениий</div>
            )}
            
            {messages.map((msg) => {
              const isOwn = msg.userId === userId;
              const userColor = this.getUserColor(msg.userId);
              
              return (
                <div 
                  key={msg.id} 
                  className={`message ${isOwn ? 'message-own' : 'message-other'}`}
                  style={!isOwn ? { backgroundColor: userColor } : {}}
                >
                  <div className="message-header">
                    <span className="message-user">
                      {isOwn ? 'Вы' : `Аноним`}
                    </span>
                  </div>
                  <div className="message-text">{msg.content}</div>
                </div>
              );
            })}
            <div ref={(el) => { this.messagesEndRef = el; }} />
          </div>
        </div>

        <div className="input-area">
          <textarea
            value={inputText}
            onChange={(e) => this.setState({ inputText: e.target.value })}
            onKeyDown={this.handleKeyDown}
            placeholder="Введите сообщение"
            disabled={loading}
            rows={3}
          />
          <button 
            onClick={this.sendMessage}
            disabled={loading || !inputText.trim()}
          >
            Отправить
          </button>
        </div>
      </div>
    );
  }
}

export default Chat;