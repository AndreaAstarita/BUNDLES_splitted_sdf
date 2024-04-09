/**
* CLASS_RL.js
* @NApiVersion 2.1
*/
define(["N/log", "N/search", "N/record", "N/render", "N/file", "N/xml"], function (log, search, record, render, file, xml) {
    // Funzioni di autogenerazione delle cartelle:
    function findFolder(folderName, folderParentName) {
        var customFilters = [];
        customFilters.push(["name", "is", folderName]);
        customFilters.push("AND");
        customFilters.push([
            "parent",
            "anyof",
            folderParentName ? folderParentName : "@NONE@",
        ]);
        var folderSearchObj = search.create({
            type: "folder",
            filters: customFilters,
            columns: ["internalid"],
        });
        var searchResultCount = folderSearchObj.runPaged().count;
        var folderId;
        if (searchResultCount >= 1) {
            folderSearchObj.run().each(function (result) {
                folderId = result.getValue({
                    name: "internalid",
                });
                return false;
            });
        } else {
            return null;
        }
        return folderId;
    }

    function createFolder(nameFolder, folderParentId) {
        var folderRecord = record.create({
            type: record.Type.FOLDER,
            isDynamic: true,
        });
        folderRecord.setValue({
            fieldId: "name",
            value: nameFolder,
        });
        if (folderParentId) {
            folderRecord.setValue({
                fieldId: "parent",
                value: folderParentId,
            });
        }
        var folderId = folderRecord.save({
            enableSourcing: true,
            ignoreMandatoryFields: true,
        });
        return folderId;
    }

    function generateFolderFromPath(path) {
        var folderHierarchy = path.split("/");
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

    // FUNZIONI CHE CREANO I RECORD DA XML..................(IN PROGRESS...)
    
    function popolaRecord(filePath, fileName) {
        var autoFolder = generateFolderFromPath(filePath); // definisco il nome della cartella nel file cabinet
        var sentence = '';
        var xmlFileContent = file.load(filePath+'/'+fileName).getContents();
        var xmlDocument = xml.Parser.fromString({
            text: xmlFileContent
        });
        var bookNode = xml.XPath.select({
            node: xmlDocument,
            xpath: '//b:book'
        });
    }

});  