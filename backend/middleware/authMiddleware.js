import jwt from 'jsonwebtoken';

export const protect = (req, res, next) => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Token mancante' });
    }

    try {
        const token = header.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.account = { id: decoded.id };
        next();
    } catch (error) {
        res.status(401).json({ message: 'Token non valido o scaduto' });
    }
};