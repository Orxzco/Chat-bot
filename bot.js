import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers } from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import fs from 'fs';
import path from 'path';
import pino from 'pino';
import { fileURLToPath } from 'url';

// Define __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load configurations
const configPath = path.join(__dirname, 'config.json');
let config = {};

function loadConfig() {
    try {
        const data = fs.readFileSync(configPath, 'utf8');
        config = JSON.parse(data);
        console.log('⚙️ Configuración cargada correctamente.');
    } catch (err) {
        console.error('❌ Error al cargar config.json:', err);
        process.exit(1);
    }
}

// Initial config load
loadConfig();

// Watch config.json for live updates without restarting the bot!
fs.watchFile(configPath, (curr, prev) => {
    console.log('🔄 Detectado cambio en config.json. Recargando configuraciones...');
    loadConfig();
});

async function startBot() {
    const authDir = path.join(__dirname, 'auth_info');
    
    // Set up local file session authentication
    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    console.log('🤖 Obteniendo la versión más reciente de WhatsApp Web...');
    let version = [2, 3000, 1017531287]; // Fallback version
    try {
        const { version: latestVersion, isLatest } = await fetchLatestBaileysVersion();
        version = latestVersion;
        console.log(`✅ Usando versión WhatsApp Web: v${version.join('.')} (Última: ${isLatest})`);
    } catch (err) {
        console.log(`⚠️ No se pudo obtener la última versión, usando fallback v${version.join('.')}`);
    }

    console.log('🤖 Inicializando conexión con WhatsApp...');
    
    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false, // We will handle showing it customly
        logger: pino({ level: 'info' }), // Output logs to diagnose connection closure
        browser: Browsers.macOS('Desktop'),
        defaultQueryTimeoutMs: undefined
    });

    // Save session credentials on updates
    sock.ev.on('creds.update', saveCreds);

    // Monitor Connection States
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if (qr) {
            console.clear();
            console.log('\n=========================================================');
            console.log('📱 ¡CÓDIGO QR GENERADO! ESCANEA CON TU WHATSAPP:');
            console.log('=========================================================');
            qrcode.generate(qr, { small: true });
            console.log('Instrucciones:');
            console.log('1. Abre WhatsApp en tu teléfono.');
            console.log('2. Ve a Configuración / Ajustes -> Dispositivos vinculados.');
            console.log('3. Presiona "Vincular dispositivo" y escanea el código QR de arriba.\n');
        }

        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            
            console.log(`⚠️ Conexión cerrada. Código de estado: ${statusCode}`);
            
            if (shouldReconnect) {
                console.log('🔄 Intentando reconectar en 5 segundos...');
                setTimeout(() => startBot(), 5000);
            } else {
                console.log('❌ Dispositivo desvinculado manualmente.');
                console.log('Eliminando sesión anterior e iniciando nuevo escaneo...');
                try {
                    fs.rmSync(authDir, { recursive: true, force: true });
                } catch (e) {
                    console.error('Error al limpiar auth_info:', e);
                }
                setTimeout(() => startBot(), 2000);
            }
        } else if (connection === 'open') {
            console.clear();
            console.log('\n=========================================================');
            console.log('✅ ¡BOT DE WHATSAPP CONECTADO Y ACTIVO!');
            console.log(`Asistente: ${config.botName}`);
            console.log(`Número de desvío del enlace: +${config.ownerNumber}`);
            console.log('Listo para recibir y responder mensajes automatizados.');
            console.log('=========================================================\n');
        }
    });

    // Handle incoming messages
    sock.ev.on('messages.upsert', async (m) => {
        if (m.type !== 'notify') return;

        for (const message of m.messages) {
            // Avoid responding to own messages or group messages
            if (message.key.fromMe) continue;
            
            const sender = message.key.remoteJid;
            if (!sender.endsWith('@s.whatsapp.net')) continue; // Ignore groups and channels

            // Extract message body text
            let text = '';
            if (message.message?.conversation) {
                text = message.message.conversation;
            } else if (message.message?.extendedTextMessage?.text) {
                text = message.message.extendedTextMessage.text;
            }

            text = text.trim().toLowerCase();
            if (!text) continue;

            const contactName = message.pushName || 'Usuario';
            console.log(`📬 [Mensaje Recibido] De: ${contactName} (${sender.split('@')[0]}) - Mensaje: "${text}"`);

            // Auto-Read/Send visual feedback (Optional double checkmark mark as read)
            try {
                await sock.readMessages([message.key]);
            } catch (e) {
                // Ignore silent errors if read receipt not supported
            }

            // Chatbot Response Routing Logic
            if (text === '1' || text === '2' || text === '3' || text === '4') {
                const reply = config.replies[text];
                await sock.sendMessage(sender, { text: reply });
                console.log(`📤 [Respuesta Enviada] Enviando respuesta de opción ${text}`);
            } else if (['hola', 'buenos dias', 'buenas tardes', 'buenas noches', 'hello', 'hi', 'start', 'iniciar', 'menu', 'menú', 'ayuda'].includes(text)) {
                // Personalize greeting with user name if available
                const personalizedWelcome = config.welcomeMessage.replace('¡Hola!', `¡Hola *${contactName}*!`);
                await sock.sendMessage(sender, { text: personalizedWelcome });
                console.log(`📤 [Respuesta Enviada] Saludo de bienvenida`);
            } else {
                // General text input: send default fallback instruction + menu
                const reply = `${config.defaultReply}\n\n${config.welcomeMessage}`;
                await sock.sendMessage(sender, { text: reply });
                console.log(`📤 [Respuesta Enviada] Mensaje de error (opción no válida)`);
            }
        }
    });
}

// Handle uncaught processes exceptions to prevent bot crashes
process.on('uncaughtException', (err) => {
    console.error('❌ Excepción no capturada en Node:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Promesa rechazada no controlada:', reason);
});

// Run the Bot
startBot();
