/**
* @NModuleScope Public
* @NApiVersion 2.x
*/
define(["N/task", 'N/record', 'N/search'], function (task, record, search) {
    //funzione per gestire chiamate multiple di un map reduce con più deploymentid
    function runMapReduceWithRetry(scriptId, params, deploymentIds) {
        var scriptSearch = search.create({
            type: "script",
            filters: [
                ['scriptid', 'is', scriptId]
            ],
            columns: ['internalid']
        });
        var scriptSearchResult = scriptSearch.run().getRange({ start: 0, end: 1 });
        if (scriptSearchResult.length > 0) {
            var scriptInternalId = scriptSearchResult[0].getValue({ name: 'internalid' });
            log.debug('ID dello Script: ' + scriptId);
            log.debug('Internal ID dello Script: ' + scriptInternalId);
        } else {
            log.debug('Nessuno script trovato con l\'ID fornito.');
        }
        var scriptRecord = record.load({
            type: "script",
            id: scriptInternalId
        });
        var scriptType = scriptRecord.getValue({
            fieldId: 'scripttype'
        });
        log.debug('Tipo di Script: ' + scriptType);
        deploymentIds = deploymentIds || [1]; // Default a [1] se non viene fornito nessun deployment ID
        if (scriptType === 'SCHEDULED') {
            var mrTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: scriptId,
                params: params,
                deploymentId: deploymentIds[0] // Usa il primo deployment ID
            });
        }
        else if (scriptType === 'MAPREDUCE') {
            var mrTask = task.create({
                taskType: task.TaskType.MAP_REDUCE,
                scriptId: scriptId,
                params: params,
                deploymentId: deploymentIds[0] // Usa il primo deployment ID
            });
        }
        try {
            var taskId = mrTask.submit();
            log.audit('Task avviato con ID ' + taskId);
            log.debug("mrTask.deploymentId", mrTask.deploymentId)
        } catch (e) {
            // log.debug("e.code",e.code)
            // log.debug("e.name",e.name)
            if (e.name === 'FAILED_TO_SUBMIT_JOB_REQUEST_1' || e.name === 'MAP_REDUCE_ALREADY_RUNNING') {
                // Se la task è già in esecuzione, cerca un altro deployment ID e riprova
                for (var i = 1; i < deploymentIds.length; i++) {
                    mrTask.deploymentId = deploymentIds[i];
                    try {
                        var taskId = mrTask.submit();
                        log.audit('Task avviato con ID ' + taskId);
                        log.debug("mrTask.deploymentId", mrTask.deploymentId)
                        return;
                    } catch (e) {
                        if (e.name !== 'FAILED_TO_SUBMIT_JOB_REQUEST_1' || e.name !== 'MAP_REDUCE_ALREADY_RUNNING') {
                            log.error('Errore durante l\'avvio della task', e);
                            return;
                        }
                    }
                }
                // Se tutti i deployment ID sono già in esecuzione, esce con errore
                log.error('Tutti i deployment ID della task sono già in esecuzione');
            } else {
                log.error('Errore durante l\'avvio della task', e);
            }
        }
    }
    return {
        runMapReduceWithRetry: runMapReduceWithRetry,
    };
});