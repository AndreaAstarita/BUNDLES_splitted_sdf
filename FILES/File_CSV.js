function creaCSV(testata, dati, separatore) {
    var testataCSV = testata.join(separatore) + "\r\n";
    var riga = [];
    var corpo = [];
    
    for (ii = 0; ii < dati.length; ii++) {
        riga = [];
        for (t = 0; t < testata.length; t++) {
            // Individuo l'elemento dell'array a partire da un elemento dell'oggeto di cui fa parte
            var elem = dati[ii].find(i => i.label === testata[t]);
            if (elem) {
                riga.push(elem.value);
            } else {
                riga.push("");
            }
        }
        riga = riga.join(separatore);
        corpo.push(riga);
        // FINE RIGA
    }
    var corpoCSV = corpo.join("\r\n");
    csv = testataCSV + corpoCSV;
    return csv;
}

// ISTRUZIONI: esempio di file di input
/* var csvHead = ['Nome', 'Cognome', 'Tel'];
   var vscBody = [
        [
            { label: 'Nome', value: 'Andrea' },
            { label: 'Cognome', value: 'Astarita' },
            { label: 'Tel', value: '76575' }
        ],
        [
            { label: 'Nome', value: 'Paolo' },
            { label: 'Cognome', value: 'Astarita' },
            { label: 'Tel', value: '666' }
        ]
    ];  
*/
