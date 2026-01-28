/**
* CLASS_SS.js
* @NApiVersion 2.1
*/
define(["N/task"], function (task) {
    //funzione per gestire chiamate multiple di un map reduce con più deploymentid
    function runMapReduceWithRetry(scriptId, params, deploymentIds) {
        deploymentIds = deploymentIds || [1]; // Default a [1] se non viene fornito nessun deployment ID
        var mrTask = task.create({
            taskType: task.TaskType.MAP_REDUCE,
            scriptId: scriptId,
            params: params,
            deploymentId: deploymentIds[0] // Usa il primo deployment ID
        });

        try {
            var taskId = mrTask.submit();
            log.audit('Task Map/Reduce avviata con ID ' + taskId);
            log.debug("mrTask.deploymentId",mrTask.deploymentId)
        } catch (e) {
            // log.debug("e.code",e.code)
            // log.debug("e.name",e.name)
            if (e.name === 'MAP_REDUCE_ALREADY_RUNNING') {
                // Se la task è già in esecuzione, cerca un altro deployment ID e riprova
                for (var i = 1; i < deploymentIds.length; i++) {
                    mrTask.deploymentId = deploymentIds[i];
                    try {
                        var taskId = mrTask.submit();
                        log.audit('Task Map/Reduce avviata con ID ' + taskId);
                        log.debug("mrTask.deploymentId",mrTask.deploymentId)
                        return;
                    } catch (e) {
                        if (e.name !== 'MAP_REDUCE_ALREADY_RUNNING') {
                            log.error('Errore durante l\'avvio della task Map/Reduce', e);
                            return;
                        }
                    }
                }
                // Se tutti i deployment ID sono già in esecuzione, esce con errore
                log.error('Tutti i deployment ID della task Map/Reduce sono già in esecuzione');
            } else {
                log.error('Errore durante l\'avvio della task Map/Reduce', e);
            }
        }
    }
    return {
        runMapReduceWithRetry: runMapReduceWithRetry,
    };
});