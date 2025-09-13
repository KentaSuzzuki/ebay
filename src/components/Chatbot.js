import React, { useState, useEffect } from 'react';
import openaiService from '../services/openaiService';

const Chatbot = ({ onComplete }) => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I\'m here to help you create an amazing eBay listing. Let me ask you a few questions to understand what you\'re selling.'
    }
  ]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [listingData, setListingData] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const questions = [
    'What is the name of your product?',
    'What category does this item belong to?',
    'What is the condition of the item? (New, Like New, Good, Fair, Poor)',
    'What is the starting price or Buy It Now price?',
    'What are the key features and benefits of this product?',
    'Are there any specific shipping or return policies?',
    'Do you have any additional images or details you\'d like to mention?'
  ];

  const questionKeys = [
    'productName',
    'category',
    'condition',
    'price',
    'features',
    'policies',
    'additionalInfo'
  ];

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const userMessage = {
      role: 'user',
      content: userInput
    };

    setMessages(prev => [...prev, userMessage]);
    
    // Store the answer
    const updatedData = {
      ...listingData,
      [questionKeys[currentQuestion]]: userInput
    };
    setListingData(updatedData);

    setUserInput('');
    setIsLoading(true);

    try {
      // Use OpenAI API to generate response
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const aiResponse = await openaiService.generateChatResponse(
        conversationHistory,
        questions[currentQuestion],
        userInput
      );

      const assistantMessage = {
        role: 'assistant',
        content: aiResponse
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
      
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        // All questions answered, complete the chatbot
        setTimeout(() => {
          onComplete(updatedData);
        }, 1000);
      }
    } catch (error) {
      console.error('Error getting AI response:', error);
      // Fallback to simple response
      const assistantMessage = {
        role: 'assistant',
        content: getNextResponse()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
      
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        setTimeout(() => {
          onComplete(updatedData);
        }, 1000);
      }
    }
  };

  const getNextResponse = () => {
    if (currentQuestion < questions.length - 1) {
      return `Great! ${questions[currentQuestion + 1]}`;
    } else {
      return 'Perfect! I have all the information I need. Let me create some template options for your eBay listing.';
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h2>Let's Create Your eBay Listing</h2>
        <p>I'll ask you a few questions to understand your product better.</p>
      </div>

      <div className="chat-messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-content">
              {message.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="message-content loading">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
      </div>

      {currentQuestion < questions.length && (
        <div className="chat-input-container">
          <div className="current-question">
            <strong>Question {currentQuestion + 1}:</strong> {questions[currentQuestion]}
          </div>
          <div className="input-group">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your answer here..."
              className="chat-input"
            />
            <button 
              onClick={handleSendMessage}
              className="btn"
              disabled={!userInput.trim()}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
