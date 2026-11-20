import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Account from '../models/Account.js';

const generaToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

export const register = async (req, res) => {
    try {
        const { nomeUtente, email, password } = req.body;

        if (!nomeUtente || !email || !password) {
            return res.status(400).json({ message: 'Compila tutti i campi' });
        }

        const esistente = await Account.findOne({
            $or: [{ email: email.toLowerCase() }, { nomeUtente }]
        });
        if (esistente) {
            return res.status(409).json({ message: 'Nome utente o email già in uso' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const account = await Account.create({
            nomeUtente,
            email,
            password: passwordHash
        });

        res.status(201).json({
            message: 'Registrazione completata con successo',
            account: {
                id: account._id,
                nomeUtente: account.nomeUtente,
                email: account.email
            }
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messaggi = Object.values(error.errors).map((e) => e.message);
            return res.status(400).json({ message: messaggi.join(', ') });
        }
        console.error(error);
        res.status(500).json({ message: 'Errore del server' });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Inserisci email e password' });
        }

        const account = await Account.findOne({ email: email.toLowerCase() }).select('+password');
        const passwordCorretta = account && (await bcrypt.compare(password, account.password));

        if (!passwordCorretta) {
            return res.status(401).json({ message: 'Credenziali non valide' });
        }

        res.json({
            token: generaToken(account._id),
            account: {
                id: account._id,
                nomeUtente: account.nomeUtente,
                email: account.email
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Errore del server' });
    }
};

export const getMe = async (req, res) => {
    try {
        const account = await Account.findById(req.account.id).populate('cartePossedute');
        if (!account) {
            return res.status(404).json({ message: 'Account non trovato' });
        }
        res.json(account);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Errore del server' });
    }
};