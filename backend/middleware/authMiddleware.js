import jwt from 'jsonwebtoken';

function ControlloToken(req, res, next) {
    const headAuth = req.headers.authorization;

    // Verifica la presenza dell'access token
    if (!headAuth?.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Non autorizzato: Token mancante o malformato'
        });
    }

    // Estrae il token dall'header
    const token = headAuth.split(' ')[1];
     try {
        // Verifica firma e scadenza del token
        const decoded = jwt.verify(
            token,
            process.env.ACCESS_TOKEN,
            { algorithms: ['HS256'] }
        );

        // Salva l'identificativo dell'utente nella richiesta
        req.user = decoded.id;

        next();

    } catch (err) {
        return res.status(401).json({
            message: 'Token non valido o scaduto'
        });
    }
}

export default ControlloToken;