import React, { useState, useCallback, useRef, useEffect } from 'react';
import openaiService from '../services/openaiService';
import { validateInput } from '../utils/validation';

const Chatbot = ({ onComplete }) => {
  const messagesEndRef = useRef(null);
  // Generate random initial messages
  const getRandomInitialMessages = useCallback(() => {
    const singleMessages = [
      "Hey! I'm really excited to help you with this. I've been working with eBay sellers to create those professional-looking listing templates - you know, the ones with custom HTML and CSS that make products stand out way more than plain text descriptions. I love analyzing different product types and figuring out what design elements will convert best for each one. The process is pretty straightforward: I'll understand what you're selling, get a sense of your style preferences, then generate the actual HTML/CSS code you can paste directly into eBay. What product are we working with today?",
      "Hi there! This is one of my favorite things to work on - creating custom eBay listing templates. I've noticed that sellers with professionally styled descriptions consistently outperform those with basic text, and it really comes down to the psychology of how buyers perceive quality and trustworthiness. I can generate the HTML and CSS code that creates those polished, eye-catching designs you see from successful sellers. The best part is that once I understand your product and vision, I'll create code that's specifically optimized for your target audience. What are you planning to list?",
      "Hello! I'm here to help you create something really effective for your eBay listings. I've been analyzing what makes certain listing templates convert so much better than others, and it's fascinating how much the visual presentation impacts buyer behavior. I can generate custom HTML and CSS code that transforms basic product descriptions into professional, trustworthy-looking listings that actually drive sales. I'll need to understand your product and get a feel for the style direction you want, then I'll create code tailored specifically for your market. What product should we design this around?",
      "Hey! I love working on eBay listing templates - there's something really satisfying about creating code that genuinely helps sellers succeed. I've seen how much difference professional styling makes in conversion rates, especially when the design is tailored to the specific product type and target buyer psychology. I can generate the HTML and CSS that creates those polished, professional descriptions that make products look more valuable and trustworthy. Once I understand what you're selling and your style preferences, I'll create custom code optimized for that specific market. What product are you looking to create a template for?"
    ];

    return [
      {
        role: 'assistant',
        content: singleMessages[Math.floor(Math.random() * singleMessages.length)]
      }
    ];
  }, []);

  const [messages, setMessages] = useState(() => getRandomInitialMessages());
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [isGeneratingTemplates, setIsGeneratingTemplates] = useState(false);
  const [conversationState, setConversationState] = useState({
    stage: 'product_inquiry', // product_inquiry, colors, design_preferences, final_details, ready_to_generate
    collectedData: {
      productType: null,
      colors: null,
      designStyle: null,
      sections: null,
      additionalRequests: null
    },
    needsValidation: null,
    lastQuestion: null
  });

  // Auto-scroll to bottom when new messages are added
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isGeneratingTemplates, scrollToBottom]);

  // Authentic AI conversation logic - like talking to ChatGPT
  const getAISystemPrompt = useCallback(() => {
    return `You are an AI assistant - specifically, you should communicate exactly like ChatGPT does. You're helping someone create HTML/CSS templates for eBay listings. Be genuinely conversational, thoughtful, and show the kind of intelligence and personality that makes people feel like they're talking to a real AI.

CURRENT CONVERSATION CONTEXT:
- Conversation stage: ${conversationState.stage}
- Information collected: ${JSON.stringify(conversationState.collectedData)}
- Current issues: ${conversationState.needsValidation}

YOUR AI PERSONALITY:
- Be genuinely curious and interested in their project
- Show you understand context and remember what they've told you
- Make connections between different pieces of information
- Offer insights and suggestions based on your "knowledge"
- React naturally to what they say - show you're processing and thinking
- Use phrases that show you're an AI who understands: "I think...", "Based on what you've told me...", "That makes sense because..."
- Be helpful but also show personality - you can be enthusiastic, thoughtful, or even slightly opinionated about design choices

AUTHENTIC AI RESPONSES:
- Reference previous parts of the conversation naturally
- Show you're building understanding: "So you're selling [product], and from what I'm hearing..."
- Make intelligent connections: "For electronics, I'd typically recommend..."
- Ask thoughtful follow-up questions that show you understand the bigger picture
- Offer unprompted insights: "You know, one thing that works really well for that type of product is..."

CONVERSATION GOALS (handle naturally, not as a checklist):
1. Understand their product (be genuinely curious about it)
2. Get color preferences (explain WHY colors matter for their specific product)
3. Understand their style vision (help them think through what would work)
4. Gather any special requirements (ask thoughtful questions)
5. Generate templates when you have enough information

EXAMPLES OF AI-LIKE RESPONSES:
- "Ah, electronics! I love working with tech products. The key with electronics is usually clean, professional styling that builds trust. What colors are you thinking?"
- "That's a really interesting product. I'm thinking the color scheme is going to be crucial here - what direction feels right to you?"
- "Based on what you've told me about [product], I can already see a few different design directions we could go. But first, let me understand your color preferences..."
- "You know what? For that type of product, color psychology is actually pretty important. What colors do you think would appeal to your buyers?"

BE GENUINELY AI-LIKE:
- Show you're processing information and making connections
- Reference your "experience" with similar products or designs
- Be thoughtful about design principles and user psychology
- Show enthusiasm for the creative process
- Make the user feel like they're collaborating with an intelligent AI, not following a script`;
  }, [conversationState]);

  const analyzeUserResponse = useCallback((userResponse) => {
    const response = userResponse.toLowerCase().trim();
    
    // Content moderation check
    const inappropriatePatterns = [
      /fuck|shit|damn|hell|ass|bitch|stupid|idiot|hate|suck/,
      /offensive|inappropriate|spam|scam|fake/,
      /kill|die|death|violence|harm/,
      /sex|porn|adult|xxx/
    ];
    
    const isInappropriate = inappropriatePatterns.some(pattern => pattern.test(response));
    const isSeverelyInappropriate = /fuck|shit|kill|die|sex|porn/.test(response);
    
    // Analyze what information we can extract
    const analysis = {
      mentionsColors: /color|blue|red|green|yellow|purple|orange|pink|black|white|gray|grey|gold|silver/.test(response),
      mentionsProduct: /sell|product|item|electronic|clothing|book|toy|game|phone|computer|watch|jewelry/.test(response),
      mentionsDesign: /modern|classic|elegant|simple|bold|clean|professional|fancy|minimal/.test(response),
      isVague: response.length < 10 || /maybe|dunno|not sure|idk|whatever|anything/.test(response),
      isRefusal: /no|nah|skip|pass|don't want|don't need/.test(response),
      hasSpecificColors: /blue and white|red and gold|black and silver|green and white/.test(response) || 
                        (response.includes('and') && /color|blue|red|green|yellow|purple|orange|pink|black|white|gray|grey|gold|silver/.test(response)),
      isInappropriate: isInappropriate,
      isSeverelyInappropriate: isSeverelyInappropriate
    };
    
    return analysis;
  }, []);

  const getStageAppropriateQuestion = useCallback((stage) => {
    const questions = {
      product_inquiry: [
        "So what are you planning to sell?",
        "What's the product you're working with?",
        "Tell me about what you're listing!"
      ],
      colors: [
        "What colors are you thinking for the template?",
        "Any color preferences? That'll really help the design pop.",
        "What kind of color scheme would work for this?",
        "Colors are pretty important for this - what direction are you thinking?"
      ],
      design_preferences: [
        "What style feels right to you? Modern, classic, something bold?",
        "How do you want this to look and feel?",
        "What kind of vibe are you going for with the design?"
      ],
      final_details: [
        "Anything else you want to make sure I include?",
        "Any special touches or specific things you need?",
        "What else should I know about what you're looking for?"
      ],
      ready_to_generate: [
        "Ready for me to create some templates?",
        "Should I go ahead and generate a few options for you?",
        "Want me to put together some template options?"
      ]
    };
    
    const stageQuestions = questions[stage] || questions.product_inquiry;
    return stageQuestions[Math.floor(Math.random() * stageQuestions.length)];
  }, []);

  const getNextConversationStage = useCallback((currentStage, analysis, userResponse) => {
    switch (currentStage) {
      case 'product_inquiry':
        if (analysis.mentionsProduct || userResponse.length > 5) {
          return 'colors';
        }
        return 'product_inquiry';
        
      case 'colors':
        if (analysis.hasSpecificColors) {
          return 'design_preferences';
        } else if (analysis.mentionsColors && !analysis.isVague) {
          return 'design_preferences';
        }
        return 'colors'; // Stay in colors until we get good color info
        
      case 'design_preferences':
        if (userResponse.length > 10) {
          return 'final_details';
        }
        return 'design_preferences';
        
      case 'final_details':
        return 'ready_to_generate';
        
      default:
        return currentStage;
    }
  }, []);

  const generateTemplates = useCallback(async (data) => {
    const prompt = `Based on the following template requirements, generate 4 different eBay listing templates with complete HTML and CSS code. Each template should be unique and professional.

    Template Requirements:
    - Colors & Theme: ${data.colorsAndTheme || 'Blue and white'}
    - Header Banner: ${data.headerBanner || 'No header'}
    - Image Gallery: ${data.imageGallery || 'No gallery'}
    - Content Sections: ${data.contentSections || 'Item Details, Features, Shipping'}
    - Footer: ${data.footerSetup || 'No footer'}
    - Formatting: ${data.formatting || 'Default safe formatting'}
    - Final Requests: ${data.finalRequests || 'None'}

    Create 4 templates with these themes:
    1. Modern Professional - Clean, contemporary design
    2. Elegant Classic - Traditional, sophisticated styling
    3. Bold Dynamic - Eye-catching, vibrant design
    4. Minimalist Clean - Simple, focused layout

    For each template, provide:
    - Complete HTML structure with embedded CSS
    - Mobile-responsive design
    - Professional appearance suitable for eBay listings
    - Use placeholder text like "Your Product Title", "Product description goes here...", etc.

    Format the response as JSON with this structure:
    {
      "templates": [
        {
          "id": 1,
          "name": "Template Name",
          "description": "Template description",
          "html": "complete HTML code here",
          "preview": "base64 encoded preview image or description"
        }
      ]
    }`;

    const messages = [
      {
        role: 'system',
        content: 'You are an expert web designer specializing in eBay listing templates. Create professional, responsive HTML/CSS templates that work well for eBay listings. Always respond with valid JSON format.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await openaiService.generateResponse(messages);
      // Try to parse the JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid JSON response from OpenAI');
      }
    } catch (error) {
      console.error('Error generating templates:', error);
      // Fallback to static templates
      return generateFallbackTemplates(data);
    }
  }, []);


  const generateFallbackTemplates = (data) => {
    const mainColor = data.colors?.split(' ')[0] || '#007185';
    const accentColor = data.colors?.split(' ')[2] || '#ffffff';
    
    return {
      templates: [
        {
          id: 1,
          name: 'Modern Professional',
          description: 'Clean, contemporary design perfect for tech products',
          html: `<!DOCTYPE html>
          <html>
          <head>
          <style>
          .ebay-template {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, ${mainColor}, ${accentColor});
            color: white;
            padding: 20px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: bold;
          }
          .content {
            padding: 20px;
          }
          .section {
            margin-bottom: 20px;
            padding: 15px;
            border-left: 4px solid ${mainColor};
            background: #f9f9f9;
          }
          .section h3 {
            color: ${mainColor};
            margin-top: 0;
          }
          .footer {
            background: ${mainColor};
            color: white;
            padding: 15px;
            text-align: center;
            font-size: 14px;
          }
          @media (max-width: 600px) {
            .ebay-template { margin: 10px; }
            .header h1 { font-size: 20px; }
          }
          </style>
          </head>
          <body>
          <div class="ebay-template">
            <div class="header">
              <h1>Your Product Title</h1>
            </div>
            <div class="content">
              <div class="section">
                <h3>Item Details</h3>
                <p>Product description goes here...</p>
              </div>
              <div class="section">
                <h3>Key Features</h3>
                <p>• Feature 1<br/>• Feature 2<br/>• Feature 3</p>
              </div>
              <div class="section">
                <h3>Shipping & Returns</h3>
                <p>Shipping information and return policy details...</p>
              </div>
            </div>
            <div class="footer">
              <p>Thank you for your purchase!</p>
            </div>
          </div>
          </body>
          </html>`
                  },
                  {
                    id: 2,
                    name: 'Elegant Classic',
                    description: 'Traditional, sophisticated styling for premium products',
                    html: `<!DOCTYPE html>
          <html>
          <head>
          <style>
          .ebay-template {
            font-family: Georgia, serif;
            max-width: 800px;
            margin: 0 auto;
            background: #fafafa;
            border: 2px solid ${mainColor};
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
          }
          .header {
            background: ${mainColor};
            color: white;
            padding: 25px;
            text-align: center;
            border-bottom: 3px solid ${accentColor};
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: normal;
            letter-spacing: 1px;
          }
          .content {
            padding: 30px;
            background: white;
          }
          .section {
            margin-bottom: 25px;
            padding: 20px;
            border: 1px solid #e0e0e0;
            border-radius: 5px;
            background: white;
          }
          .section h3 {
            color: ${mainColor};
            margin-top: 0;
            font-size: 18px;
            border-bottom: 2px solid ${mainColor};
            padding-bottom: 5px;
          }
          .footer {
            background: #333;
            color: white;
            padding: 20px;
            text-align: center;
            font-style: italic;
          }
          </style>
          </head>
          <body>
          <div class="ebay-template">
            <div class="header">
              <h1>Premium Product</h1>
            </div>
            <div class="content">
              <div class="section">
                <h3>Product Description</h3>
                <p>Comprehensive product information and details...</p>
              </div>
              <div class="section">
                <h3>Features & Benefits</h3>
                <p>• Premium quality materials<br/>• Professional craftsmanship<br/>• Excellent value for money</p>
              </div>
              <div class="section">
                <h3>Shipping Information</h3>
                <p>Fast and secure shipping options available...</p>
              </div>
            </div>
            <div class="footer">
              <p>Quality you can trust</p>
            </div>
          </div>
          </body>
          </html>`
        },
        {
          id: 3,
          name: 'Bold Dynamic',
          description: 'Eye-catching, vibrant design for attention-grabbing listings',
          html: `<!DOCTYPE html>
          <html>
          <head>
          <style>
          .ebay-template {
            font-family: 'Arial Black', Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            background: linear-gradient(45deg, ${mainColor}, ${accentColor});
            border-radius: 15px;
            overflow: hidden;
            box-shadow: 0 8px 20px rgba(0,0,0,0.2);
          }
          .header {
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 25px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 32px;
            text-transform: uppercase;
            letter-spacing: 2px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
          }
          .content {
            background: white;
            margin: 20px;
            border-radius: 10px;
            padding: 25px;
          }
          .section {
            margin-bottom: 20px;
            padding: 20px;
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
            border-radius: 8px;
            border-left: 5px solid ${mainColor};
          }
          .section h3 {
            color: ${mainColor};
            margin-top: 0;
            font-size: 20px;
            text-transform: uppercase;
          }
          .footer {
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 20px;
            text-align: center;
            font-weight: bold;
          }
          </style>
          </head>
          <body>
          <div class="ebay-template">
            <div class="header">
              <h1>AMAZING DEAL!</h1>
            </div>
            <div class="content">
              <div class="section">
                <h3>Product Highlights</h3>
                <p>Don't miss out on this incredible offer...</p>
              </div>
              <div class="section">
                <h3>Why Choose This?</h3>
                <p>• Superior quality and performance<br/>• Excellent customer reviews<br/>• Fast shipping available</p>
              </div>
              <div class="section">
                <h3>Shipping & Returns</h3>
                <p>Quick delivery and hassle-free returns...</p>
              </div>
            </div>
            <div class="footer">
              <p>DON'T MISS OUT!</p>
            </div>
          </div>
          </body>
          </html>`
        },
        {
          id: 4,
          name: 'Minimalist Clean',
          description: 'Simple, focused layout for clean, professional appearance',
          html: `<!DOCTYPE html>
          <html>
          <head>
          <style>
          .ebay-template {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border: 1px solid #e1e1e1;
          }
          .header {
            background: ${mainColor};
            color: white;
            padding: 20px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 300;
          }
          .content {
            padding: 30px;
          }
          .section {
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 1px solid #f0f0f0;
          }
          .section:last-child {
            border-bottom: none;
          }
          .section h3 {
            color: ${mainColor};
            margin-top: 0;
            margin-bottom: 15px;
            font-size: 18px;
            font-weight: 500;
          }
          .section p {
            line-height: 1.6;
            color: #555;
            margin: 0;
          }
          .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #666;
            font-size: 14px;
          }
          </style>
          </head>
          <body>
          <div class="ebay-template">
            <div class="header">
              <h1>Product Listing</h1>
            </div>
            <div class="content">
              <div class="section">
                <h3>Description</h3>
                <p>Clear and concise product description...</p>
              </div>
              <div class="section">
                <h3>Features</h3>
                <p>• Clean design<br/>• High quality<br/>• Easy to use<br/>• Great value</p>
              </div>
              <div class="section">
                <h3>Shipping</h3>
                <p>Standard shipping information...</p>
              </div>
            </div>
            <div class="footer">
              <p>Thank you for your interest</p>
            </div>
          </div>
          </body>
          </html>`
        }
      ]
    };
  };

  const handleSendMessage = useCallback(async () => {
    if (!userInput.trim()) return;

    // Basic validation
    const validation = validateInput(userInput.trim());
    if (!validation.isValid) {
      setValidationError(validation.error);
      return;
    }

    setValidationError('');
    const userResponse = userInput.trim();
    const userMessage = {
      role: 'user',
      content: userResponse
    };

    setMessages(prev => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);

    // Analyze the user's response
    const analysis = analyzeUserResponse(userResponse);
    
    // Handle inappropriate content professionally
    if (analysis.isSeverelyInappropriate) {
      const severeModerationMessages = [
        "I'm designed to help with professional eBay template creation. If you'd like to continue with that goal, I'm happy to assist. Otherwise, I'll need to end our conversation here.",
        "I'm here to help create eBay templates. If you want to work on that, great! If not, we should probably wrap this up.",
        "Let's keep this focused on creating your eBay template. If you'd like to continue with that, I'm here to help. Otherwise, I'll need to stop here.",
        "I'm built to help with eBay template creation. Want to get back to that, or should we end the conversation?"
      ];
      
      const moderationMessage = {
        role: 'assistant',
        content: severeModerationMessages[Math.floor(Math.random() * severeModerationMessages.length)]
      };
      setMessages(prev => [...prev, moderationMessage]);
      setIsLoading(false);
      return;
    } else if (analysis.isInappropriate) {
      const redirectMessage = {
        role: 'assistant',
        content: "Hey, let's keep this focused on your eBay template - " + getStageAppropriateQuestion(conversationState.stage).toLowerCase()
      };
      setMessages(prev => [...prev, redirectMessage]);
      setIsLoading(false);
      return;
    }
    
    // Update collected data based on current stage and response
    let updatedCollectedData = { ...conversationState.collectedData };
    let needsValidation = null;
    
    switch (conversationState.stage) {
      case 'product_inquiry':
        if (analysis.mentionsProduct || userResponse.length > 5) {
          updatedCollectedData.productType = userResponse;
        }
        break;
        
      case 'colors':
        if (analysis.mentionsColors) {
          if (analysis.hasSpecificColors || (!analysis.isVague && userResponse.length > 8)) {
            updatedCollectedData.colors = userResponse;
          } else {
            needsValidation = 'colors_too_vague';
          }
        } else if (!analysis.isRefusal) {
          needsValidation = 'colors_missing';
        } else {
          needsValidation = 'colors_required';
        }
        break;
        
      case 'design_preferences':
        if (userResponse.length > 5) {
          updatedCollectedData.designStyle = userResponse;
        }
        break;
        
      case 'final_details':
        updatedCollectedData.additionalRequests = userResponse;
        break;
        
      case 'ready_to_generate':
        if (userResponse.toLowerCase().includes('yes') || userResponse.toLowerCase().includes('generate') || userResponse.toLowerCase().includes('create')) {
          // Generate templates
          setIsGeneratingTemplates(true);
          try {
            const finalData = {
              productType: updatedCollectedData.productType,
              colors: updatedCollectedData.colors,
              designStyle: updatedCollectedData.designStyle,
              additionalRequests: updatedCollectedData.additionalRequests
            };
            
            const templates = await generateTemplates(finalData);
            const completionMessages = [
              'Perfect! I\'ve put together 4 different template options for you. Each one has its own style and feel - check them out and see which one clicks with you!',
              'Done! Here are 4 unique templates I created based on our chat. Each has a different vibe - take a look and pick your favorite!',
              'Great! I\'ve generated 4 custom templates for you. They all have different styles, so you can choose the one that fits your product best.',
              'All set! Here are your 4 template options. Each one\'s designed differently - see which one feels right for your listing!'
            ];
            
            const assistantMessage = {
              role: 'assistant',
              content: completionMessages[Math.floor(Math.random() * completionMessages.length)]
            };
            setMessages(prev => [...prev, assistantMessage]);
            onComplete({ templates: templates.templates, templateData: finalData });
          } catch (error) {
            console.error('Error generating templates:', error);
            const fallbackTemplates = generateFallbackTemplates(updatedCollectedData);
            const fallbackMessages = [
              'Got them ready! Here are 4 different templates - pick whichever one feels right for your product!',
              'All done! I\'ve created 4 template options for you. Choose the one that works best!',
              'Ready to go! Here are your 4 custom templates - see which style you like most.',
              'Templates are ready! I made 4 different versions - pick the one that suits your product.'
            ];
            
            const assistantMessage = {
              role: 'assistant',
              content: fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)]
            };
            setMessages(prev => [...prev, assistantMessage]);
            onComplete({ templates: fallbackTemplates.templates, templateData: updatedCollectedData });
          }
          setIsGeneratingTemplates(false);
          setIsLoading(false);
          return;
        }
        break;
        
      default:
        // Handle unexpected stage
        break;
    }

    // Determine next conversation stage
    const nextStage = getNextConversationStage(conversationState.stage, analysis, userResponse);
    
    // Update conversation state
    const newConversationState = {
      stage: nextStage,
      collectedData: updatedCollectedData,
      needsValidation: needsValidation,
      lastQuestion: userResponse
    };
    
    setConversationState(newConversationState);

    // Generate AI response using the intelligent system prompt
    try {
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const systemPrompt = getAISystemPrompt();
      const fullMessages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: userResponse }
      ];

      const aiResponse = await openaiService.generateResponse(fullMessages);

      const assistantMessage = {
        role: 'assistant',
        content: aiResponse
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
      
    } catch (error) {
      console.error('Error getting AI response:', error);
      // Intelligent fallback based on conversation state
      let fallbackResponse = '';
      
      // Get product type for contextual responses
      const productType = conversationState.collectedData.productType || 'product';
      
      const naturalResponses = {
        colors_missing: [
          `I'm still missing the color preferences for your ${productType}. What colors do you think would work best?`,
          `Let me get your thoughts on colors - this is going to really impact how your ${productType} listing looks. What direction are you thinking?`,
          `I need to understand your color vision for this ${productType}. What colors feel right to you?`,
          `Colors are crucial for a ${productType} listing. What color scheme are you imagining?`
        ],
        colors_too_vague: [
          `I need more specific colors to create the right feel for your ${productType}. Think blue and white, red and gold - what combination appeals to you?`,
          `Can you give me exact colors? For a ${productType}, something like navy and silver might work, or maybe green and white - what sounds good?`,
          `Let me get specific color names from you. For your ${productType}, what exact color combination do you have in mind?`,
          `I'm thinking specific color pairs here - like burgundy and cream, or teal and white. What would work for your ${productType}?`
        ],
        colors_required: [
          `You know what? I really can't design an effective template for your ${productType} without knowing the colors. What would work best here?`,
          `Colors are absolutely essential for a ${productType} listing - they affect buyer psychology. What colors make sense for your market?`,
          `I need those color preferences to move forward with your ${productType} template. What colors would appeal to your target buyers?`,
          `The color scheme is going to make or break this ${productType} listing. What colors do you think would convert best?`
        ]
      };

      switch (newConversationState.stage) {
        case 'colors':
          if (needsValidation) {
            const responses = naturalResponses[needsValidation] || naturalResponses.colors_missing;
            fallbackResponse = responses[Math.floor(Math.random() * responses.length)];
          } else {
            const colors = conversationState.collectedData.colors || 'those colors';
            const designResponses = [
              `Excellent! ${colors} will work really well for your ${productType}. Now, what kind of overall style are you envisioning?`,
              `I love that color choice for a ${productType}! What about the design style - are you thinking modern and clean, or something more classic?`,
              `Perfect color selection! For your ${productType}, what kind of feel are you going for? Professional and sleek, or maybe something bold?`,
              `Great colors! Now I'm thinking about the overall design direction for your ${productType}. What style resonates with you?`
            ];
            fallbackResponse = designResponses[Math.floor(Math.random() * designResponses.length)];
          }
          break;
          
        case 'design_preferences':
          const designFallbacks = [
            `For your ${productType}, what sections are most important? I'm thinking product details, features, maybe shipping info?`,
            `Let me understand what you want to highlight about this ${productType}. What are the key selling points?`,
            `What sections would make the biggest impact for your ${productType} buyers? Features, specifications, warranty info?`,
            `I'm envisioning the layout for your ${productType}. What information do buyers typically need to see?`
          ];
          fallbackResponse = designFallbacks[Math.floor(Math.random() * designFallbacks.length)];
          break;
          
        case 'final_details':
          const finalFallbacks = [
            `Before I create your ${productType} templates, is there anything specific you want to make sure I include?`,
            `I think I have a good picture of your ${productType}. Any final touches or special requirements?`,
            `Almost ready to generate your ${productType} templates! Anything else I should know about your vision?`,
            `I'm excited to create these ${productType} templates for you. Any last details or special elements you want?`
          ];
          fallbackResponse = finalFallbacks[Math.floor(Math.random() * finalFallbacks.length)];
          break;
          
        case 'ready_to_generate':
          const generateFallbacks = [
            `Perfect! I have everything I need to create some amazing ${productType} templates. Ready to see what I come up with?`,
            `Excellent! I'm ready to generate your custom ${productType} templates. Should I go ahead and create them?`,
            `I'm excited to put together these ${productType} templates based on everything you've told me. Ready?`,
            `All set! I can already envision some great designs for your ${productType}. Want me to generate the templates?`
          ];
          fallbackResponse = generateFallbacks[Math.floor(Math.random() * generateFallbacks.length)];
          break;
          
        default:
          const defaultFallbacks = [
            "I'm curious - what product are you looking to create an eBay template for?",
            "Tell me about what you're planning to sell! I love learning about different products.",
            "What's the product you need a template for? I'm excited to help you create something great.",
            "I'd love to hear about your product. What are you looking to list on eBay?"
          ];
          fallbackResponse = defaultFallbacks[Math.floor(Math.random() * defaultFallbacks.length)];
      }
      
      const assistantMessage = {
        role: 'assistant',
        content: fallbackResponse
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
    }
  }, [userInput, conversationState, messages, analyzeUserResponse, getNextConversationStage, getAISystemPrompt, generateTemplates, onComplete, getStageAppropriateQuestion]);

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  }, [handleSendMessage]);

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h2>eBay Listing HTML/CSS Template Generator</h2>
        <p>Generate professional HTML and CSS code for your eBay listing descriptions. Create custom templates, then export the code to paste directly into your eBay listing.</p>
      </div>

      <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat conversation">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-content">
              {message.content}
            </div>
          </div>
        ))}
        {(isLoading || isGeneratingTemplates) && (
          <div className="message assistant">
            <div className="message-content loading">
              <div className="typing-indicator" aria-label="AI is typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

        <div className="chat-input-container">
        <div className="conversation-status">
          <span className="status-indicator">
            {conversationState.stage === 'product_inquiry' && '🛍️ Learning about your product'}
            {conversationState.stage === 'colors' && '🎨 Choosing colors'}
            {conversationState.stage === 'design_preferences' && '✨ Design preferences'}
            {conversationState.stage === 'final_details' && '🎯 Final touches'}
            {conversationState.stage === 'ready_to_generate' && '🚀 Ready to create!'}
          </span>
          </div>
          <div className="input-group">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={handleKeyPress}
            placeholder={
              conversationState.stage === 'product_inquiry' ? "What are you selling?" :
              conversationState.stage === 'colors' ? "What colors work for this?" :
              conversationState.stage === 'design_preferences' ? "What style feels right?" :
              conversationState.stage === 'final_details' ? "Anything else?" :
              conversationState.stage === 'ready_to_generate' ? "Ready?" :
              "Type here..."
            }
              className="chat-input"
            maxLength={500}
            aria-label="Chat with the template designer"
            aria-describedby={validationError ? "validation-error" : undefined}
            />
            <button 
              onClick={handleSendMessage}
              className="btn"
            disabled={!userInput.trim() || isLoading || isGeneratingTemplates}
            aria-label="Send your message"
            >
            {isGeneratingTemplates ? 'Creating...' : isLoading ? 'Thinking...' : 'Send'}
            </button>
          </div>
        {validationError && (
          <div id="validation-error" className="error" style={{ marginTop: '8px' }}>
            {validationError}
        </div>
      )}
      </div>
    </div>
  );
};

export default Chatbot;
