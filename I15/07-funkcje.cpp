#include <iostream>

double srednia(int oceny[], int n) {
    int suma = 0;
    for (int i = 0; i < n; ++i) {
        suma += oceny[i];
    }
    return static_cast<double>(suma) / n;
}

int maxOcena(int oceny[], int n) {
    int maksimum = oceny[0];
    for (int i = 1; i < n; ++i) {
        if (oceny[i] > maksimum) {
            maksimum = oceny[i];
        }
    }
    return maksimum;
}

bool czyZdal(double srednia) {
    return srednia >= 2.0;
}

void podniesPrzezWartosc(int ocena) {
    // Zmieniamy kopie. Oryginal w main pozostaje bez zmian.
    if (ocena < 6) {
        ++ocena;
    }
    std::cout << "Wewnatrz funkcji (kopia): " << ocena << '\n';
}

void podniesPrzezReferencje(int& ocena) {
    // Referencja wskazuje na oryginal. Zmiana zostaje po wywolaniu.
    if (ocena < 6) {
        ++ocena;
    }
}

int main() {
    const int limit = 100;
    int oceny[limit];
    int n;

    std::cout << "Ile ocen (1-100)? ";
    if (!(std::cin >> n) || n < 1 || n > limit) {
        std::cerr << "Niepoprawna liczba ocen.\n";
        return 1;
    }

    std::cout << "Podaj " << n << " ocen od 1 do 6: ";
    for (int i = 0; i < n; ++i) {
        if (!(std::cin >> oceny[i]) || oceny[i] < 1 || oceny[i] > 6) {
            std::cerr << "Niepoprawna ocena nr " << i + 1 << ".\n";
            return 1;
        }
    }

    double wynik = srednia(oceny, n);
    std::cout << "Srednia: " << wynik << '\n';
    std::cout << "Max: " << maxOcena(oceny, n) << '\n';
    std::cout << "Zdal: " << (czyZdal(wynik) ? "TAK" : "NIE") << '\n';

    std::cout << "Pierwsza ocena przed zmiana: " << oceny[0] << '\n';
    podniesPrzezWartosc(oceny[0]);
    std::cout << "Po przekazaniu przez wartosc: " << oceny[0] << '\n';
    podniesPrzezReferencje(oceny[0]);
    std::cout << "Po przekazaniu przez referencje: " << oceny[0] << '\n';

    // AI Review: int tworzy kopie, a int& pozwala zmienic oryginal.
    // static_cast<double> przed dzieleniem zachowuje czesc ulamkowa.
    return 0;
}

// Testy: 3 5 4 3 -> srednia 4, max 5, zdal TAK, 5 po wartosci, 6 po referencji.
//        2 5 4   -> srednia 4.5.
// WSL: g++ -std=c++17 07-funkcje.cpp -o 07-funkcje && ./07-funkcje
