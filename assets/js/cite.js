// Adds a Cite button to each paper that copies its BibTeX
(() => {
  const ayse = 'Coskun, Ayse and Eris, Furkan and Joshi, Ajay and Kahng, Andrew B. and Ma, Yenai and ';
  const BIB = {
    astra: ['misc', 'won2026astrasim', {
      title: '{ASTRA-sim} 3.0: Next-Level Distributed Machine Learning Simulations via High-Fidelity {GPU} and Infrastructure Modeling',
      author: 'Won, William and Yoo, Jinsun and Ta, Tuan and Dey, Moumita and Balogh, Andy and Datta, Pradosh and Eris, Furkan and Green, Conor and Liu, Winston and Man, Changhai and Mandal, Kingshuk and Rai, Amos and Ramakrishnaiah, Vinay and Shah, Ruchi and Sidler, David and Sikhwal, Harsh and Wu, Hanjiang and Krishna, Tushar and Beckmann, Bradford M.',
      year: 2026, eprint: '2606.10440', archivePrefix: 'arXiv', primaryClass: 'cs.DC', url: 'https://arxiv.org/abs/2606.10440' }],
    photonic: ['article', 'demirkiran2023electrophotonic', {
      title: 'An Electro-Photonic System for Accelerating Deep Neural Networks',
      author: 'Demirkiran, Cansu and Eris, Furkan and Wang, Gongyu and Elmhurst, Jonathan and Moore, Nick and Harris, Nicholas C. and Basumallik, Ayon and Reddi, Vijay Janapa and Joshi, Ajay and Bunandar, Darius',
      journal: 'ACM Journal on Emerging Technologies in Computing Systems', volume: 19, number: 4, pages: '1--31', year: 2023, doi: '10.1145/3606949' }],
    puppeteer: ['article', 'eris2022puppeteer', {
      title: 'Puppeteer: A Random Forest Based Manager for Hardware Prefetchers Across the Memory Hierarchy',
      author: "Eris, Furkan and Louis, Marcia and Eris, Kubra and Abell{\\'a}n, Jos{\\'e} and Joshi, Ajay",
      journal: 'ACM Transactions on Architecture and Code Optimization', volume: 20, number: 1, articleno: 19, year: 2022, doi: '10.1145/3570304' }],
    thesis: ['phdthesis', 'eris2022thesis', {
      title: 'Leveraging Machine Learning for Managing Prefetchers and Designing Secure Standard Cells',
      author: 'Eris, Furkan', school: 'Boston University', year: 2022, url: 'https://hdl.handle.net/2144/44479' }],
    forests: ['inproceedings', 'eris2021forests', {
      title: 'Custom Tailored Suite of Random Forests for Prefetcher Adaptation',
      author: 'Eris, Furkan and Louis, Marcia and Canakci, Sadullah and Abellan, Jose and Joshi, Ajay',
      booktitle: 'The International Symposium on Computer Architecture (ISCA-MLArchSys)', year: 2021, url: 'https://people.bu.edu/joshi/files/puppeteer_mlarchsys_2021.pdf' }],
    directfuzz: ['inproceedings', 'canakci2021directfuzz', {
      title: '{DirectFuzz}: Automated Test Generation for {RTL} Designs using Directed Graybox Fuzzing',
      author: 'Canakci, Sadullah and Delshadtehrani, Leila and Eris, Furkan and Taylor, Michael Bedford and Egele, Manuel and Joshi, Ajay',
      booktitle: '2021 58th ACM/IEEE Design Automation Conference (DAC)', pages: '529--534', year: 2021, doi: '10.1109/DAC18074.2021.9586289' }],
    tcad: ['article', 'coskun2020crosslayer', {
      title: 'Cross-Layer Co-Optimization of Network Design and Chiplet Placement in {2.5-D} Systems',
      author: ayse + 'Narayan, Aditya and Srinivas, Vaishnav',
      journal: 'IEEE Transactions on Computer-Aided Design of Integrated Circuits and Systems', volume: 39, number: 12, pages: '5183--5196', year: 2020, doi: '10.1109/TCAD.2020.2970019' }],
    iccad: ['inproceedings', 'coskun2018crosslayer', {
      title: 'A Cross-Layer Methodology for Design and Optimization of Networks in {2.5D} Systems',
      author: ayse + 'Srinivas, Vaishnav',
      booktitle: 'Proceedings of the International Conference on Computer-Aided Design (ICCAD)', pages: '101:1--101:8', year: 2018, doi: '10.1145/3240765.3240768' }],
    date: ['inproceedings', 'eris2018darksilicon', {
      title: 'Leveraging Thermally-Aware Chiplet Organization in {2.5D} Systems to Reclaim Dark Silicon',
      author: 'Eris, Furkan and Joshi, Ajay and Kahng, Andrew B. and Ma, Yenai and Mojumder, Saiful and Zhang, Tiansheng',
      booktitle: '2018 Design, Automation \\& Test in Europe Conference \\& Exhibition (DATE)', pages: '1441--1446', year: 2018, doi: '10.23919/DATE.2018.8342238' }],
    barc: ['inproceedings', 'coskun2018darksilicon', {
      title: 'Reclaiming Dark Silicon Using Thermally-Aware Chiplet Organization in {2.5D} Integrated Systems',
      author: ayse + 'Zhang, Tiansheng',
      booktitle: 'Boston area ARChitecture (BARC) Workshop', year: 2018 }],
  };
  const format = ([type, key, fields]) => `@${type}{${key},\n${Object.entries(fields).map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}\n`;

  for (const [id, entry] of Object.entries(BIB)) {
    const paper = document.getElementById(id), venue = paper.querySelector('.v');
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'cite'; button.textContent = 'Cite';
    button.setAttribute('aria-live', 'polite'); button.title = 'Copy BibTeX';
    venue.append(venue.querySelector('a') ? ', ' : document.createElement('br'), button);
    button.addEventListener('click', async () => {
      const text = format(entry);
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'BibTeX copied';
        setTimeout(() => { button.textContent = 'Cite'; }, 2000);
      } catch {
        // No clipboard access (plain HTTP, or refused): show the text to copy by hand
        if (!paper.querySelector('.bib')) {
          const pre = document.createElement('pre');
          pre.className = 'bib'; pre.textContent = text; paper.append(pre);
        }
        getSelection().selectAllChildren(paper.querySelector('.bib'));
      }
      if (typeof gtag === 'function') gtag('event', 'cite_copy', { item_id: id });
    });
  }
})();
