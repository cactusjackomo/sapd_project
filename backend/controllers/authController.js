import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import AccountModel from '../models/AccountModel.js';
import RefreshToken from '../models/RefreshTokenModel.js';
import Card from '../models/CardModel.js';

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


//Registrazione utente
export const registerUser = async(req, res) => {
    const {email, nomeUtente, password} = req.body;
    try {
        const userExists = await AccountModel.findOne({$or: [{email}, {nomeUtente}]});
        if (userExists) {
            return res.status(400).json({message: 'Utente già esistente con questa email o username.'});
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new AccountModel({
            email,
            nomeUtente,
            password: hashedPassword,
        });
        await newUser.save();

        const {Accesstoken, refreshToken} = generateToken(newUser._id);
        await RefreshToken.create({ token: refreshToken, userId: newUser._id });
        res.cookie('token', refreshToken, cookieOptions);

        res.status(201).json({
            message: 'Utente registrato con successo!!',
            accessToken: Accesstoken,
            user: {
                id: newUser._id,
                nomeUtente: newUser.nomeUtente,
                email: newUser.email,
            }
        });
    } catch (error) {
        console.error('Errore durante la registrazione:', error);
        res.status(400).json({message: 'Errore durante la registrazione, riprova.'});
    }
};

//Login utente
export const loginUser = async (req, res) => {
    const {email, password} = req.body;
    try {
        if ((typeof email !== 'string') || (typeof password !== 'string') || (!email.trim()) || (!password)) {
            return res.status(400).json({message: 'Credenziali mancanti o non valide'})
        };

        const user = await AccountModel
            .findOne({$or: [{email}, {nomeUtente: email}]})
            .select('+password');

        if (user) {
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) return res.status(401).json({message: 'Credenziali non valide'});
            const {Accesstoken,refreshToken} = generateToken(user._id)

            await RefreshToken.create({ token: refreshToken, userId: user._id }); //Salvataggio dei refreshToken nel database

            //Il refreshToken viene salvato come cookie HttpOnly
            res.cookie('token', refreshToken, cookieOptions);


            res.json({
                message: "Login effettuato con successo!",
                accessToken: Accesstoken,
                user: {
                    id: user._id,
                    nomeUtente: user.nomeUtente,
                    email: user.email,
                }
            });

        } else {
            return res.status(401).json({message: 'Credenziali non valide'})
        }
    } catch (err) {
        console.error('Errore in loginUser:', err);
        res.status(500).json({message: 'Errore server'});
    }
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