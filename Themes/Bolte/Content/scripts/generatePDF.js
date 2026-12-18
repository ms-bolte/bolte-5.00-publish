document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("generatePdfBtn")?.addEventListener("click", generatePDF);
    document.getElementById("materiale")?.addEventListener("change", toggleAndetMateriale);
    document.getElementById("d1")?.addEventListener("input", autoSyncD2);
});

// Funktion til at vise/skjule "Andet" materialefelt
function toggleAndetMateriale() {
    const materiale = document.getElementById("materiale").value;
    const andetMaterialeGroup = document.getElementById("andetMaterialeGroup");

    if (materiale === "Andet") {
        andetMaterialeGroup.style.display = "block";
    } else {
        andetMaterialeGroup.style.display = "none";
    }
}

// Funktion til automatisk synkronisering af d₂ med d₁
function autoSyncD2() {
    const d1 = parseFloat(document.getElementById("d1").value);
    const d2Field = document.getElementById("d2");

    if (!isNaN(d1) && d1 > 0 && !d2Field.dataset.userChanged) {
        d2Field.value = d1; // Synkroniser d₂ med d₁
    }
}

// Hvis brugeren manuelt ændrer d₂, markeres det for at undgå overskrivning
document.getElementById("d2")?.addEventListener("input", function () {
    this.dataset.userChanged = "true";
});

function generatePDF() {
    try {
        console.log("Genererer PDF...");

        if (!window.jspdf) {
            console.error("Fejl: jsPDF er ikke indlæst korrekt!");
            alert("Fejl: jsPDF er ikke fundet. Tjek din CDN.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Hent værdier fra inputfelterne
        const h1 = document.getElementById("h1")?.value || "N/A"; 
        const e  = document.getElementById("h2")?.value || "N/A"; 
        const d1 = document.getElementById("d1")?.value || "N/A"; 
        const d2 = document.getElementById("d2")?.value || "N/A"; 
        const b  = document.getElementById("l")?.value || "N/A";  
        const d3 = document.getElementById("d3")?.value || "N/A"; 
        const antal = document.getElementById("antal")?.value || "N/A";
        let materiale = document.getElementById("materiale")?.value || "N/A";

        if (materiale === "Andet") {
            materiale = document.getElementById("andetMateriale")?.value || "N/A";
        }

        doc.setFont("helvetica", "bold");
       	doc.text("Teknisk Dokumentation", 10, 20);
	doc.text("Tilbud: Info@bolte.dk", 10, 30);
        doc.setFont("helvetica", "normal");

        doc.text(`h1: ${h1}`, 10, 40);
        doc.text(`e: ${e}`, 10, 50);
        doc.text(`d2: ${d1}`, 10, 60);
        doc.text(`d3: ${d2}`, 10, 70);
        doc.text(`b: ${b}`, 10, 80);
        doc.text(`d3: ${d3}`, 10, 90);
        doc.text(`Antal: ${antal}`, 10, 100);
        doc.text(`Materiale: ${materiale}`, 10, 110);

        // Hent teknisk tegning
        let img = document.getElementById("techDrawing");

        if (!img || !img.src) {
            console.error("Fejl: Teknisk tegning kunne ikke findes.");
            alert("Fejl: Teknisk tegning mangler eller har en forkert filsti.");
            return;
        }
	
	

        console.log("Billede kilde:", img.src);

        // Hent logo fra bolte.dk og teknisk tegning
        Promise.all([
            fetch(img.src).then(response => response.blob()).then(blobToBase64),
            fetch("https://bolte.dk/images/thumbs/0398058_0397970_0001520_logo.png").then(response => response.blob()).then(blobToBase64)
        ]).then(([techDrawingBase64, logoBase64]) => {
            // Tilføj teknisk tegning til PDF
            doc.addImage(techDrawingBase64, "PNG", 10, 120, 180, 100);

            // Tilføj bolte.dk logo i højre hjørne
            doc.addImage(logoBase64, "PNG", 110, 10, 77, 22);

            // Tilføj copyright nederst på siden
            doc.setFontSize(10);
            doc.text("© bolte.dk - denne tegning er ejet af Bolte.dk", 70, 240);

            // Gem PDF
            doc.save("teknisk_dokumentation.pdf");
            console.log("PDF genereret succesfuldt!");
        }).catch(error => {
            console.error("Fejl ved indlæsning af billeder:", error);
            alert("Kunne ikke indlæse billeder. Se konsollen.");
        });

    } catch (error) {
        console.error("Fejl ved generering af PDF:", error);
        alert("Der opstod en fejl ved generering af PDF. Se konsollen for detaljer.");
    }
}

// Funktion til at konvertere Blob til Base64
function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}
