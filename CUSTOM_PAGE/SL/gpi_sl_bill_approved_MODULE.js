/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log', 'N/ui/serverWidget', 'N/encode', 'N/search', 'N/redirect', 'N/url', 'N/file', 'N/https', 'N/translation', 'N/format', 'N/runtime', './../../BUNDLES/SAVED_SEARCH/SS_MODULE_V4', './../../LIB/./underscore_ns',
    './../MODULE_FORM_V2'], // ATTENZIONE: cambiare il riferimento al modulo MODULE_FORM_V2 quando lo si deploya su un ambiente
    /**
     * @param {log} log
     */
    (log, serverWidget, encode, search, redirect, url, file, https, translation, format, runtime, ssModule, _, MODULE_FORM) => {
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */

        /*     
             function getExcelDate(date) {
                 if (date && date != '') {
                     return formatDateToFormula(format.parse({ type: format.Type.DATE, value: date })) + "T00:00:00.000"
                 }
                 return '';
             }
        */

        const onRequest = (scriptContext) => {
            // Get Connection Parameters:
            var scriptObj = runtime.getCurrentScript();
            var ssArr = JSON.parse(scriptObj.getParameter({ name: 'custscript_ss_bill' }));
            // PArametri da trasformare in Array:
            var campiData = (scriptObj.getParameter({ name: 'custscript_campi_data_bills' }) ? scriptObj.getParameter({ name: 'custscript_campi_data_bills' }).split(',') : '');
            var campiNum = (scriptObj.getParameter({ name: 'custscript_campi_num_bills' }) ? scriptObj.getParameter({ name: 'custscript_campi_num_bills' }).split(',') : '');
            var campiString = (scriptObj.getParameter({ name: 'custscript_campi_string_bills' }) ? scriptObj.getParameter({ name: 'custscript_campi_string_bills' }).split(',') : '');
            // campiLink == > Deve essere passato in formato oggetto
            var campiLink = (scriptObj.getParameter({ name: 'custscript_campi_link_bills' }) ? JSON.parse(scriptObj.getParameter({ name: 'custscript_campi_link_bills' })) : '');
            var campiListNoLink = (scriptObj.getParameter({ name: 'custscript_campi_lista_nolink' }) ? scriptObj.getParameter({ name: 'custscript_campi_lista_nolink' }).split(',') : '');

            //var nomeExcel = (scriptObj.getParameter({ name: 'custscript_nome_excel' }) ? scriptObj.getParameter({ name: 'custscript_nome_excel' }) : '');
            // Imposto i filtri che corrispondono ai campi che voglio inserire nella form
            var filtriObj = (scriptObj.getParameter({ name: 'custscript_oggetto_filtro_bill' }) ? JSON.parse(scriptObj.getParameter({ name: 'custscript_oggetto_filtro_bill' })) : '');
            var pageTitle = (scriptObj.getParameter({ name: 'custscript_titolo_bill' }) ? scriptObj.getParameter({ name: 'custscript_titolo_bill' }) : '');
            var csAssociato = (scriptObj.getParameter({ name: 'custscript_client_script_bill' }) ? scriptObj.getParameter({ name: 'custscript_client_script_bill' }) : '');
            var templateHtml = (scriptObj.getParameter({ name: 'custscript_template_html_bill' }) ? scriptObj.getParameter({ name: 'custscript_template_html_bill' }) : '');
            var templateExcel = (scriptObj.getParameter({ name: 'custscript_template_excel_bill' }) ? scriptObj.getParameter({ name: 'custscript_template_excel_bill' }) : '');
            var actionButtons = (scriptObj.getParameter({ name: 'custscript_action_buttons' }) ? JSON.parse(scriptObj.getParameter({ name: 'custscript_action_buttons' })) : '');


            log.debug('PARAMETRI DEPLOYMENT:<br>ssMain<br>campiData<br>campiNum<br>campiLink',
                '<br>' + campiData + '<br>' + campiNum + '<br>' + campiLink);

            var params = scriptContext.request.parameters;
            log.debug('params GET:', params);

            var resReport = MODULE_FORM.creaPaginaDaSS(
                ssArr,
                campiData,
                campiNum,
                campiString,
                campiLink,
                campiListNoLink,
                filtriObj,
                csAssociato,
                templateHtml,
                templateExcel,
                pageTitle,
                actionButtons,
                params
            );


            if (params['custpage_asof_generate_excel'] === 'T') {
                scriptContext.response.writeFile({
                    file: resReport
                });
            } else {
                // Date Project:
                resReport.addField({
                    id: 'custpage_approved_date',
                    type: serverWidget.FieldType.DATE,
                    label: "Data approvazione",
                    container: 'custpage_filters'
                }).defaultValue = ((params.custpage_approved_date !== null && params.custpage_approved_date !== '') ? params.custpage_approved_date : '');

                scriptContext.response.writePage(resReport);
            }

        }

        return {
            onRequest: onRequest
        };
    });
