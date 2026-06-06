// Chat Widget Configuration
const WHATSAPP_NUMBER = "525574891522"; // Mexico (+52) 5574891522

// Chat State
let chatState = {
    step: "name", // name -> menu -> selection -> end
    userName: "",
    userInterest: ""
};

// UI Elements
const chatWidget = document.getElementById('chat-widget');
const chatLauncher = document.getElementById('chat-launcher');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const chatForm = document.getElementById('chat-form');
const notificationBadge = document.querySelector('.notification-badge');

// Toggle Chat Open/Close
function toggleChat() {
    chatWidget.classList.toggle('active');
    if (chatWidget.classList.contains('active')) {
        // Hide badge when opened
        if (notificationBadge) {
            notificationBadge.style.display = 'none';
        }
        // Auto focus input
        setTimeout(() => chatInput.focus(), 300);
    }
}

function openChat() {
    if (!chatWidget.classList.contains('active')) {
        toggleChat();
    }
}

// Format time as HH:MM
function getFormattedTime() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Append a message to the chat container
function appendMessage(sender, text, options = [], waButtonText = null, waMessageText = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${sender}`;

    let htmlContent = `<div class="message-bubble">${text}</div>`;

    // Add Options if any
    if (options.length > 0) {
        htmlContent += `<div class="chat-options-container">`;
        options.forEach(opt => {
            htmlContent += `<button class="chat-option-btn" onclick="handleOptionClick('${opt}')">${opt}</button>`;
        });
        htmlContent += `</div>`;
    }

    // Add WhatsApp Button if requested
    if (waButtonText && waMessageText) {
        const encodedMsg = encodeURIComponent(waMessageText);
        const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMsg}`;
        htmlContent += `
            <a href="${waUrl}" target="_blank" class="wa-link-btn">
                <i class="fa-brands fa-whatsapp"></i> ${waButtonText}
            </a>
        `;
    }

    htmlContent += `<div class="message-time">${getFormattedTime()}</div>`;
    messageDiv.innerHTML = htmlContent;
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Show typing indicator
function showTypingIndicator() {
    const indicatorDiv = document.createElement('div');
    indicatorDiv.className = 'message message-bot typing-indicator';
    indicatorDiv.innerHTML = `
        <div class="message-bubble">
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    chatMessages.appendChild(indicatorDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return indicatorDiv;
}

// Handle Form Submission (Text Input)
function handleUserSubmit(event) {
    event.preventDefault();
    const val = chatInput.value.trim();
    if (!val) return;

    // Display user message
    appendMessage('user', val);
    chatInput.value = '';

    // Process State
    if (chatState.step === "name") {
        chatState.userName = val;
        chatState.step = "menu";
        
        // Disable text input while user clicks options
        chatInput.disabled = true;
        chatInput.placeholder = "Selecciona una opción arriba...";
        
        const indicator = showTypingIndicator();
        setTimeout(() => {
            indicator.remove();
            appendMessage(
                'bot', 
                `¡Mucho gusto, ${chatState.userName}! 👋 ¿En qué te puedo ayudar el día de hoy?`, 
                ["1. Información de Servicios", "2. Precios y Cotización", "3. Hablar con un Asesor"]
            );
        }, 1200);
    } else {
        // Fallback for text input in menu/end state
        const indicator = showTypingIndicator();
        setTimeout(() => {
            indicator.remove();
            appendMessage(
                'bot',
                `Para brindarte la mejor atención, te sugiero enlazarte directamente a nuestro WhatsApp oficial.`,
                [],
                "Contactar por WhatsApp",
                `Hola, soy ${chatState.userName}. Me gustaría recibir asistencia sobre su chatbot.`
            );
        }, 1000);
    }
}

// Handle Option Button Clicks
function handleOptionClick(selectedOption) {
    // Show option as user message
    appendMessage('user', selectedOption);
    
    chatState.userInterest = selectedOption;
    chatState.step = "selection";
    
    // Remove the options from the UI (optional, but we just let it scroll)
    const indicator = showTypingIndicator();
    
    setTimeout(() => {
        indicator.remove();
        
        let replyText = "";
        let waMsg = "";
        
        if (selectedOption.includes("1. Información")) {
            replyText = `Ofrecemos soluciones avanzadas de chatbots que se conectan a tu WhatsApp para atender clientes, calificar prospectos y responder preguntas frecuentes de forma automática 24/7. 🚀`;
            waMsg = `Hola! Vengo de su sitio web. Soy ${chatState.userName} y me interesa conocer más sobre sus servicios de Chatbots de WhatsApp.`;
        } else if (selectedOption.includes("2. Precios")) {
            replyText = `Nuestros planes son flexibles y se adaptan al volumen de mensajes de tu negocio. Para diseñarte una cotización a la medida, un asesor te atenderá personalmente. 💼`;
            waMsg = `Hola! Soy ${chatState.userName} y me gustaría recibir una cotización a la medida para un chatbot de WhatsApp.`;
        } else {
            replyText = `Excelente. Te conectaré de inmediato con nuestro asesor de guardia para resolver todas tus dudas de forma personalizada. 📲`;
            waMsg = `Hola, mi nombre es ${chatState.userName}. Solicito hablar con un asesor de guardia por favor.`;
        }
        
        appendMessage(
            'bot', 
            `${replyText}\n\nPresiona el botón de abajo para enlazarte directamente con mi WhatsApp personal y continuar la conversación:`, 
            [],
            "Enlazar con WhatsApp", 
            waMsg
        );
        
        // Re-enable text input in case they want to chat more
        chatInput.disabled = false;
        chatInput.placeholder = "Escribe un mensaje...";
        chatState.step = "end";
    }, 1500);
}

// Automatically trigger notification badge pulse after 3 seconds
window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (notificationBadge && !chatWidget.classList.contains('active')) {
            notificationBadge.style.transform = 'scale(1.2)';
            setTimeout(() => notificationBadge.style.transform = 'scale(1)', 300);
        }
    }, 3000);
});
