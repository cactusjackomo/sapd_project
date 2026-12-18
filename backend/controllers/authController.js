import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import AccountModel from '../models/AccountModel.js';
import RefreshToken from '../models/RefreshTokenModel.js';
import crypto from 'crypto';
import { verifyMessage, isAddress } from 'ethers';
import WalletNonce from '../models/walletNonceModel.js';
import Card from '../models/CardModel.js';
import { giveWelcomePack } from '../services/packService.js';

//Funzione per generare i token
const generateToken = function(userId) {
    const Accesstoken = jwt.sign({id: userId}, process.env.ACCESS_TOKEN, {expiresIn: '15m'});
    const refreshToken = jwt.sign({id: userId}, process.env.REFRESH_ACCESS_TOKEN, {expiresIn: '7d'}); //Serve per ottenere nuovi access token senza dover effettuare nuovamente il login
    return {Accesstoken, refreshToken}
}

//Configurazione dei cookie
const cookieOptions = {
    httpOnly: true,           // non accessibile da JS, quindi più sicuro
    secure: false,             // vale solo su https, quando sviluppiamo in locale impostiamo su 'false'
    sameSite: 'Strict',       // protezione dai CSRF
    maxAge:7 * 24 * 60 * 60 * 1000     // durata refresh token: 7 giorni
};

//Logout utente
export const logoutUser = async (req, res) => {
    const cookie = req.cookies;
    if (!cookie?.token) { //?. si chiama optional chaining e serve ad evitare undefined o null, se cookie non esiste o non contiene la proprietà token restituisce true.
        return res.status(401).json({message: 'Non hai nessun RefreshToken'});
    }
    const Refresh = cookie.token;
    try {
        await RefreshToken.deleteOne({token: Refresh});
        res.clearCookie('token', {
            httpOnly: true,
            secure: cookieOptions.secure,
            sameSite: cookieOptions.sameSite
        });
        res.json({message: 'Logout effettuato'});
    } catch (error) {
        res.status(500).json({message: 'Errore durante il logout'});
    }
};

//Refresh dell'access token
export const refreshToken = async (req,res) => {
    const cookie = req.cookies;
    if (!cookie?.token) {
        return res.status(401).json({message: 'Non hai nessun RefreshToken'});
    }
    const Refresh = cookie.token;
    //Eliminazione del refreshToken dal database
    try {
        const foundTokenDb = await RefreshToken.findOne({token: Refresh});
        if (!foundTokenDb) {
            console.log('Token NON trovato nel D');
            return res.status(403).json({message: "Proibito: Refresh token non valido o scaduto"});
        }

        jwt.verify(Refresh, process.env.REFRESH_ACCESS_TOKEN, async (e, decoded) => {  //verifica della validità del refresh token
            if (e || foundTokenDb.userId.toString() !== decoded.id.toString()) {
                return res.status(403).json({message: "Proibito: Refresh token non valido o scaduto."});
            }

            //Se il refreshToken è valido viene generato un nuovo access token
            const newAccessToken = jwt.sign(
                {id: decoded.id},
                process.env.ACCESS_TOKEN,
                {expiresIn: '15m'}
            );

            res.json({accessToken: newAccessToken});
        });
    } catch (err) {
        res.status(500).json({message: 'Errore nel server'});
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await AccountModel
            .findById(req.user)
            .select('-password')
            .populate('cartePossedute'); // sostituisce gli id con i dati delle carte

        if (!user) {
            return res.status(404).json({message: 'Utente non trovato'});
        }
        res.json({
            user: {
                id: user._id,
                nomeUtente: user.nomeUtente,
                email: user.email,
                cartePossedute: user.cartePossedute,
            }
        });
    } catch (error) {
        console.error('Errore in getMe:', error);
        res.status(500).json({message: 'Errore server'});
    }
};

// Il messaggio che l'utente firma in MetaMask
const creaMessaggio = (address, nonce) =>
    `Accedi a Friends Battle.\nIndirizzo: ${address}\nNonce: ${nonce}`;

// Passo 1: genera il nonce per l'indirizzo
export const walletNonce = async (req, res) => {
    const { address } = req.body;
    try {
        if (typeof address !== 'string' || !isAddress(address)) {
            return res.status(400).json({ message: 'Indirizzo non valido' });
        }
        const addr = address.toLowerCase();
        const nonce = crypto.randomBytes(16).toString('hex');

        await WalletNonce.findOneAndUpdate(
            { address: addr },
            { nonce, createdAt: new Date() },
            { upsert: true }
        );
        res.json({ message: creaMessaggio(addr, nonce) });
    } catch (error) {
        console.error('Errore in walletNonce:', error);
        res.status(500).json({ message: 'Errore server' });
    }
};

// Passo 2: verifica la firma, crea l'account se serve, emette i token
export const walletLogin = async (req, res) => {
    const { address, signature } = req.body;
    try {
        if (typeof address !== 'string' || !isAddress(address) || typeof signature !== 'string') {
            return res.status(400).json({ message: 'Dati non validi' });
        }
        const addr = address.toLowerCase();

        const record = await WalletNonce.findOne({ address: addr });
        if (!record) {
            return res.status(400).json({ message: 'Nonce scaduto o mancante, riprova' });
        }

        const recovered = verifyMessage(creaMessaggio(addr, record.nonce), signature);
        if (recovered.toLowerCase() !== addr) {
            return res.status(401).json({ message: 'Firma non valida' });
        }

        // il nonce vale una sola volta: una firma rubata non si può riusare
        await WalletNonce.deleteOne({ _id: record._id });

        let user = await AccountModel.findOne({ walletAddress: addr });
        if (!user) {
            user = await AccountModel.create({
                walletAddress: addr,
                nomeUtente: `Giocatore_${addr.slice(-4)}`
            });
        }
        await giveWelcomePack(user._id);
        const { Accesstoken, refreshToken } = generateToken(user._id);
        await RefreshToken.create({ token: refreshToken, userId: user._id });
        res.cookie('token', refreshToken, cookieOptions);

        res.json({
            message: 'Accesso effettuato!',
            accessToken: Accesstoken,
            user: {
                id: user._id,
                nomeUtente: user.nomeUtente,
                walletAddress: user.walletAddress,
            }
        });
    } catch (error) {
        console.error('Errore in walletLogin:', error);
        res.status(500).json({ message: 'Errore server' });
    }
};