# My Books

Classic books in short parts, with Simple English under every paragraph, word help, highlights and questions.

- [The Dream of a Ridiculous Man](ridiculous-man/), Fyodor Dostoevsky
- [The Bet](the-bet/), Anton Chekhov
- [The Death of Ivan Ilyich](ivan-ilyich/), Leo Tolstoy
- [White Nights](white-nights/), Fyodor Dostoevsky

All of them use Constance Garnett's English translations, which are in the public domain.

## Files

Each book has its own folder: `data.js` is the text and the help, and `app.js` is the reader. The home page, style, icon and offline support (`sw.js`) are shared.

To add a book, add its folder, a card in `index.html`, and its folder name in `sw.js`. Give its `app.js` its own `KEY`, so progress does not mix with another book.
