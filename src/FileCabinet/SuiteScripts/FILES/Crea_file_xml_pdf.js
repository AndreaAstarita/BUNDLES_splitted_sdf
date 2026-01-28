// Funzioni di autogenerazione delle cartelle: 
function findFolder(folderName, folderParentName) {
    var customFilters = [];
    customFilters.push(["name", "is", folderName])
    customFilters.push("AND");
    customFilters.push(["parent", "anyof", (folderParentName ? folderParentName : "@NONE@")]);
    var folderSearchObj = search.create({
        type: "folder",
        filters: customFilters,
        columns: ['internalid']
    });
    var searchResultCount = folderSearchObj.runPaged().count;
    var folderId;
    if (searchResultCount >= 1) {
        folderSearchObj.run().each(function (result) {
            folderId = result.getValue({
                name: 'internalid'
            });
            return false;
        });
    } else {
        return null
    }
    return folderId
}

function createFolder(nameFolder, folderParentId) {
    var folderRecord = record.create({
        type: record.Type.FOLDER,
        isDynamic: true
    });
    folderRecord.setValue({
        fieldId: 'name',
        value: nameFolder
    });
    if (folderParentId) {
        folderRecord.setValue({
            fieldId: 'parent',
            value: folderParentId
        });
    }
    var folderId = folderRecord.save({
        enableSourcing: true,
        ignoreMandatoryFields: true
    });
    return folderId;
}

function generateFolderFromPath(path) {
    var folderHierarchy = path.split("/")
    var parentFolder = null;
    folderHierarchy.forEach(function (element) {
        if (element) {
            var folder = findFolder(element, parentFolder);
            if (!folder) {
                parentFolder = createFolder(element, parentFolder);
            } else {
                parentFolder = folder;
            }
        }
    });

    return parentFolder;
}
// --------------------------------- Fine funzioni autogenerazione cartelle --------------------------- //

function createTableXML(classe, intestazione, valori){
    var table = "<table class=\""+classe+"\"><thead><tr>";
    for (var i = 0; i < intestazione.length; i++) {
        table +="<th><strong>"+intestazione[i]+"</strong></th>";   
    };
    table +="</tr></thead><tbody>";
    for (var i = 0; i < valori.length; i++) {
        table +="<tr>";
        for (var j = 0; j < valori[i].length; j++) {
            table += "<td>"+valori[i][j]+"</td>";
        }
        table +="</tr>";   
    };
    table +="</tbody>"+
            "</table>";
    return table;
}
function getFile(id){
    var fileXML = file.load({
        id: id
    });
    return fileXML;
}

function generatePdfFileFromRawXml(xmlStr, fileName, folderPdf) {
    // var FOLDER = 5398;
    var pdfFile = render.xmlToPdf({
        xmlString: xmlStr
    });
    
    pdfFile.folder = folderPdf;    // Corrisponde alla cartella "Attachment to Receive"
    pdfFile.name = fileName;
    var fileId = pdfFile.save()
    log.debug('File ID...',fileId)
    return fileId;
}

// ESEMPI DI UTILIZZO DELLA FUNZIONE: 
// CREO IL PDF:
var templateCSS = file.load('../template/style.css').getContents(); 
// Trasformo in stringa (altrimenti non funziona):
templateCSS = templateCSS.toString();

// oGGETTO DI ESEMPIO CHE VIENE USATO E CICLATO PER GENERARE LE RIGHE DELLA TABELLA
var nItems = xmlJsonParsed.item__nssublist.length;
        // Costruisco l'array degli articoli
        var artContents=[];
        for (var i = 0; i < nItems; i++) {
            artContents[i]=[xmlJsonParsed.item__nssublist[i].description,
            xmlJsonParsed.item__nssublist[i].quantity__nsnumber,
            xmlJsonParsed.item__nssublist[i].rate__nsnumber,
            xmlJsonParsed.item__nssublist[i].um,
            xmlJsonParsed.item__nssublist[i].taxrate,
            xmlJsonParsed.item__nssublist[i].amount__nsnumber
            ];
        }
        log.debug({
            title: 'artContents:',
            details: artContents
        });
        var articoli = createTableXML('minim2', 
                                    ['Cod.articolo',
                                    'Descrizione',
                                    'Quantit&agrave;',
                                    'Prezzo unitario',
                                    'UM',
                                    '%IVA',
                                    'Prezzo Totale'
                                    ], 
                                    artContents);


var arrayElementiXML = [];
// Popolo l'array con tutti gli elementi che devo inserire dentro il mio xml:
// Nei casi più semplici sono soltanto tabelle, ma possono essere anche immagini, paragrafi o elementi di altro tipo:
arrayElementiXML.push(articoli); // in questo caso ho un solo elemento, una tabella

function creaXML(arrElements){
    var stringElements = arrElements.join(' ');
    /*
    for (var i = 0; i < arrElements.length; i++) {
        stringElements+= arrElements[i];
    }
    */
    var xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" +
        "<!DOCTYPE pdf PUBLIC \"-//big.faceless.org//report\" \"report-1.1.dtd\">\n" +
        "<pdf lang=\"ru-RU\" xml:lang=\"ru-RU\">\n" +
        "<head>\n" +
        "<link rel=\"stylesheet\" type=\"text/css\" href=\"\"/>\n" +
        "<style>"+
        templateCSS +
        "</style>" +
        "</head>\n" +
        "<body font-size=\"18\">\n"+
        stringElements+
        "</body>\n" +
        "</pdf>";
    return xml;
}

// Uso l'autocreazione delle cartelle nel file cabinet:
var autoFolder = generateFolderFromPath('/SuiteScripts/par_customizations/par_vendor_bill'); // definisco il nome della cartella nel file cabinet
    log.debug({
        title: 'autoFolder:',
        details: autoFolder
    });

var nomeFile = 'file1'; // Nome arbitrario che può essere composto anche da un fisso + un variabile
// SALVO IL FILE PDF
var fileIdXml = generatePdfFileFromRawXml(xml, nomeFile, autoFolder);


 // ATTACCO IL FILE PDF COME ATTACHMENT al record:
 record.attach({
    record: {
        type: 'file',
        id: fileIdXml ,
    },
    to: {
        type: 'customrecord_il_import_passive_einv',
        id: cRecord.id
    }
});