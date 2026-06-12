// ==UserScript==
// @name         AutoPedir unidades nas 6
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Pede unidades automaticamente em até 6 aldeias
// @match        https://*br142.grepolis.com/game/*
// @match        https://*br143.grepolis.com/game/*
// @match        https://*br144.grepolis.com/game/*
// @match        https://*br145.grepolis.com/game/*
// @match        https://*br146.grepolis.com/game/*
// @match        https://*br147.grepolis.com/game/*
// @match        https://*br148.grepolis.com/game/*
// @match        https://*br149.grepolis.com/game/*
// @grant        unsafeWindow
// ==/UserScript==

(function(){
    const uw = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function claimUnitsSingle(town_id, farm_town_id, relation_id, option = 2) {
        const data = {
            model_url: `FarmTownPlayerRelation/${relation_id}`,
            action_name: 'claim',
            arguments: {
                farm_town_id: farm_town_id,
                type: 'units', // ⚠️ NÃO pode trocar pra "sword"
                option: option
            },
            town_id: town_id
        };

        uw.gpAjax.ajaxPost('frontend_bridge', 'execute', data);
    }

    async function claimUnitsSixForCurrentTown(option = 2) {
        const town = uw.ITowns.getCurrentTown();
        if (!town) return console.log('Nenhuma cidade ativa');

        const island_x = town.getIslandCoordinateX();
        const island_y = town.getIslandCoordinateY();
        const town_id = town.id;

        const farms = uw.MM.getOnlyCollectionByName('FarmTown').models || [];
        const relations = uw.MM.getOnlyCollectionByName('FarmTownPlayerRelation').models || [];

        const pairs = [];

        for (const farm of farms) {
            if (farm.attributes.island_x != island_x || farm.attributes.island_y != island_y) continue;

            for (const rel of relations) {
                if (rel.attributes.farm_town_id != farm.attributes.id) continue;

                if (rel.attributes.relation_status === 1) {
                    pairs.push({ farm, rel });
                }
            }
        }

        if (!pairs.length) {
            console.log('Nenhuma aldeia disponível');
            return;
        }

        const toClaim = pairs.slice(0, 6);

        console.log(`Pedindo unidades em ${toClaim.length} aldeias`);

        for (const p of toClaim) {
            claimUnitsSingle(town_id, p.farm.attributes.id, p.rel.id, option);
            await sleep(300);
        }
    }

    function addButton() {
        const target = uw.$('.tb_activities, .toolbar_activities').find('.middle');
        if (!target.length) return setTimeout(addButton, 1000);

        if (uw.$('#claim_units_6_button').length) return;

        const btn = uw.$(`
            <div id="claim_units_6_button" class="button_new" style="float:right;margin-left:6px;cursor:pointer;">
                <div class="left"></div>
                <div class="right"></div>
                <div class="caption">Pedir 6</div>
            </div>
        `);

        btn.on('click', () => claimUnitsSixForCurrentTown(2));

        target.prepend(btn);
    }

    function observeTownChange() {
        uw.$.Observer(uw.GameEvents.town.town_switch).subscribe(() => {
            setTimeout(addButton, 500);
        });
    }

    setTimeout(() => {
        addButton();
        observeTownChange();
    }, 1500);

    uw.claimUnitsSixForCurrentTown = claimUnitsSixForCurrentTown;
})();
